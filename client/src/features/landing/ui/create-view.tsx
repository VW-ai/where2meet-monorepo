'use client';

import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import './site-nav.css';
import './create.css';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Crown, MapPin } from 'lucide-react';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { CreditLine } from '@/features/blog/ui/photo-figure';
import { useCreateMeetup } from '@/features/landing/hooks/use-create-meetup';
import { useHomeMapProvider } from '@/features/landing/hooks/use-home-map-provider';
import { readPlanSeed, type PlanSeed } from '@/features/landing/model/plan-seed';
import { usePortalStore } from '@/features/portal/model/portal-store';
import {
  DEFAULT_POSTER,
  findPoster,
  FONTS,
  POSTERS,
  TITLE_FONTS,
  type TitleFont,
} from '@/features/poster/model/posters';
import { Poster } from '@/features/poster/ui/poster';
import { defineMessages, LANGUAGE_TAGS, localeFor, LocaleProvider } from '@/shared/lib/i18n';
import { browserTimeZone } from '@/shared/lib/meeting-times';
import { AppointmentPicker } from '@/shared/ui/appointment-picker';
import { LocationField } from '@/shared/ui/location-field';
import { SiteNav } from './site-nav';

const TITLE_MAX = 100;

const messages = defineMessages({
  en: {
    heading: 'Plan a meetup',
    untitled: 'Untitled meetup',
    title: 'Meetup name',
    fonts: 'Title font',
    fontNames: { classic: 'Classic', serif: 'Serif', bold: 'Bold', fun: 'Fun', fancy: 'Fancy' },
    date: 'Set a date…',
    noDate: "Can't decide when? Leave it empty and set it later.",
    clearDate: 'Decide later',
    where: 'Where: decide together',
    whereHint: "Everyone adds where they're coming from, then you pick a place on the map.",
    host: 'Your name',
    hostPlaceholder: 'Hosted by (optional)',
    from: 'Where are you coming from?',
    fromPlaceholder: 'Where are you coming from? (optional)',
    pickAddress: 'Pick an address from the suggestions, or clear it to add it later.',
    posters: 'Poster',
    start: 'Start and share the link',
    starting: 'Starting…',
    failed: "We couldn't create your meetup. Check your connection and try again.",
  },
  zh: {
    heading: '计划一次见面',
    untitled: '未命名的见面',
    title: '见面名称',
    fonts: '标题字体',
    fontNames: { classic: '经典', serif: '衬线', bold: '粗体', fun: '有趣', fancy: '花体' },
    date: '选个日期…',
    noDate: '还没定时间？先空着，之后再定。',
    clearDate: '之后再定',
    where: '地点：一起决定',
    whereHint: '每个人填上从哪里出发，再一起在地图上选地方。',
    host: '你的名字',
    hostPlaceholder: '发起人（选填）',
    from: '你从哪里出发？',
    fromPlaceholder: '你从哪里出发？（选填）',
    pickAddress: '请从建议里选一个地址，或者先清空，之后再添加。',
    posters: '海报',
    start: '开始并分享链接',
    starting: '正在创建…',
    failed: '没能创建见面。请检查网络后重试。',
  },
});

/** The invite editor: what you fill in here is the invite your friends open. */
export function CreateView() {
  const mapProvider = useHomeMapProvider();
  const locale = localeFor(mapProvider);
  const t = messages[locale];
  const user = useAuthStore((state) => state.user);
  const leaving = usePortalStore((state) => state.status === 'running');
  const { create, busy, failed } = useCreateMeetup();
  const logoRef = useRef<HTMLImageElement>(null);

  const [seed, setSeed] = useState<PlanSeed>({});
  const [title, setTitle] = useState('');
  const [font, setFont] = useState<TitleFont | null>(null);
  const [poster, setPoster] = useState(DEFAULT_POSTER);
  const [when, setWhen] = useState<Date>();
  const [name, setName] = useState('');
  const [from, setFrom] = useState({ address: '', placeId: '' });
  const [fromError, setFromError] = useState<string | null>(null);

  // Read after mount, because the page is prerendered without its query.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = readPlanSeed(params);
    const picked = findPoster(params.get('poster'));
    setSeed(next);
    if (picked) setPoster(picked);
    setTitle(next.title ?? picked?.name ?? '');
    if (next.time) setWhen(new Date(next.time));
  }, []);

  useEffect(() => {
    if (!user) return;
    const { name: userName, defaultAddress: address, defaultPlaceId: placeId } = user;
    if (userName) setName((current) => current || userName);
    if (address && placeId) {
      setFrom((current) => (current.address ? current : { address, placeId }));
    }
  }, [user]);

  const shownTitle = title.trim() || t.untitled;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = from.address.trim();
    if (address && !from.placeId) {
      setFromError(t.pickAddress);
      return;
    }
    void create(
      {
        title: shownTitle,
        ...(when && { meetingTime: when.toISOString(), meetingTimeZone: browserTimeZone() }),
        mapProvider,
        poster: poster.id,
        ...(font && { titleFont: font }),
      },
      { name: name.trim(), address, placeId: from.placeId },
      seed,
      logoRef.current
    );
  };

  return (
    <LocaleProvider locale={locale}>
      <div
        className="create"
        lang={LANGUAGE_TAGS[locale]}
        data-portal-leaving={leaving || undefined}
        style={{ '--theme': poster.theme } as CSSProperties}
      >
        <div className="create-glow" aria-hidden="true">
          <Poster poster={poster} title="" />
        </div>
        <SiteNav logoRef={logoRef} />
        <main>
          <h1 className="sr-only">{t.heading}</h1>
          <form id="create-form" onSubmit={submit} data-leave="40">
            <div className="create-box create-title">
              <input
                value={title}
                aria-label={t.title}
                placeholder={t.untitled}
                maxLength={TITLE_MAX}
                enterKeyHint="done"
                autoComplete="off"
                style={{
                  fontFamily: FONTS[font ?? 'classic'].family,
                  fontWeight: FONTS[font ?? 'classic'].weight,
                }}
                onChange={(event) => setTitle(event.target.value)}
                onKeyDown={(event) => {
                  // Enter finishes the name; it shouldn't send the invite. An IME uses it to commit.
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  event.currentTarget.blur();
                }}
              />
              <div className="create-fonts" role="group" aria-label={t.fonts}>
                {TITLE_FONTS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={font === id}
                    style={{ fontFamily: FONTS[id].family, fontWeight: FONTS[id].weight }}
                    onClick={() => setFont(font === id ? null : id)}
                  >
                    {t.fontNames[id]}
                  </button>
                ))}
              </div>
            </div>

            <div className="create-box create-date">
              <AppointmentPicker date={when} onDateTimeChange={setWhen} placeholder={t.date} />
            </div>
            <p className="create-hint">
              {when ? (
                <button type="button" onClick={() => setWhen(undefined)}>
                  {t.clearDate}
                </button>
              ) : (
                t.noDate
              )}
            </p>

            <div className="create-box create-rows">
              <div className="create-where">
                <MapPin size={18} aria-hidden="true" />
                <p>
                  <b>{t.where}</b>
                  {t.whereHint}
                </p>
              </div>
              <label className="create-host">
                <Crown size={18} aria-hidden="true" />
                <input
                  value={name}
                  aria-label={t.host}
                  placeholder={t.hostPlaceholder}
                  maxLength={50}
                  autoComplete="given-name"
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <div className="create-from">
                <label htmlFor="create-from" className="sr-only">
                  {t.from}
                </label>
                <LocationField
                  id="create-from"
                  value={from.address}
                  onChange={(address, placeId) => {
                    setFrom({ address, placeId });
                    setFromError(null);
                  }}
                  onError={setFromError}
                  invalid={!!fromError}
                  placeholder={t.fromPlaceholder}
                  provider={mapProvider}
                />
              </div>
            </div>
            {(fromError || failed) && (
              <p role="alert" className="create-error">
                {fromError ?? t.failed}
              </p>
            )}
          </form>

          <aside data-leave="0">
            <div className="create-poster">
              <Poster poster={poster} title={shownTitle} font={font} />
            </div>
            <div className="create-pick" role="group" aria-label={t.posters}>
              {POSTERS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-label={option.name}
                  aria-pressed={option === poster}
                  onClick={() => setPoster(option)}
                >
                  <Poster poster={option} title="" />
                </button>
              ))}
            </div>
            {poster.kind === 'photo' && (
              <p className="create-credit">
                <CreditLine credit={poster.credit} />
              </p>
            )}
          </aside>
        </main>
        <button
          type="submit"
          form="create-form"
          className="create-start"
          disabled={busy}
          data-leave="0"
        >
          {busy ? t.starting : t.start}
        </button>
      </div>
    </LocaleProvider>
  );
}
