'use client';

import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import './site-nav.css';
import './create.css';
import './christmas.css';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { CalendarDays, MapPinned, UserRound } from 'lucide-react';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { CreditLine } from '@/features/blog/ui/photo-figure';
import { useCreateMeetup } from '@/features/landing/hooks/use-create-meetup';
import { useHomeMapProvider } from '@/features/landing/hooks/use-home-map-provider';
import { readPlanSeed, type PlanSeed } from '@/features/landing/model/plan-seed';
import { usePortalStore } from '@/features/portal/model/portal-store';
import {
  findPoster,
  FONTS,
  parseTitleFont,
  titleScale,
  posterChoices,
  TITLE_FONTS,
  type FontId,
  type TitleFont,
} from '@/features/poster/model/posters';
import { Poster } from '@/features/poster/ui/poster';
import { defineMessages, LANGUAGE_TAGS, localeFor, LocaleProvider } from '@/shared/lib/i18n';
import { browserTimeZone } from '@/shared/lib/meeting-times';
import { AppointmentPicker } from '@/shared/ui/appointment-picker';
import { LocationField } from '@/shared/ui/location-field';
import { SiteNav } from './site-nav';

const TITLE_MAX = 100;

/** Size of the name field's text per font, so a wide font fits as many letters as a narrow one. */
const FIELD_WIDTH: Record<FontId, number> = {
  classic: 0.92,
  serif: 1.2,
  bold: 1.1,
  fun: 0.95,
  fancy: 0.9,
  soft: 0.95,
  block: 0.66,
};

const messages = defineMessages({
  en: {
    heading: 'Plan a meetup',
    title: 'Meetup name',
    fonts: 'Title font',
    fontNames: {
      classic: 'Classic',
      serif: 'Serif',
      bold: 'Bold',
      fun: 'Fun',
      fancy: 'Fancy',
      soft: 'Soft',
      block: 'Block',
    },
    date: 'Set a date, or decide later',
    clearDate: 'Decide later',
    where: 'Pick the place together',
    whereHint: 'Once everyone adds a starting point',
    host: 'Your name',
    hostPlaceholder: 'Your name (optional)',
    from: 'Where are you coming from?',
    fromPlaceholder: 'Coming from (optional)',
    pickAddress: 'Pick an address from the suggestions, or clear it to add it later.',
    posters: 'Poster',
    start: 'Start and share the link',
    starting: 'Starting…',
    failed: "We couldn't create your meetup. Check your connection and try again.",
  },
  zh: {
    heading: '计划一次见面',
    title: '见面名称',
    fonts: '标题字体',
    fontNames: {
      classic: '经典',
      serif: '衬线',
      bold: '粗体',
      fun: '有趣',
      fancy: '花体',
      soft: '柔和',
      block: '方块',
    },
    date: '选个日期，或者之后再定',
    clearDate: '之后再定',
    where: '一起选地方',
    whereHint: '等大家填好从哪里出发',
    host: '你的名字',
    hostPlaceholder: '你的名字（选填）',
    from: '你从哪里出发？',
    fromPlaceholder: '从哪里出发（选填）',
    pickAddress: '请从建议里选一个地址，或者先清空，之后再添加。',
    posters: '海报',
    start: '开始并分享链接',
    starting: '正在创建…',
    failed: '没能创建见面。请检查网络后重试。',
  },
});

/** The invite editor: what you fill in here is the invite your friends open. */
export function CreateView({ christmas = false }: { christmas?: boolean }) {
  const posters = posterChoices(christmas);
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
  const [poster, setPoster] = useState(posters[0]);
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

  // Left empty, the plan takes the poster's name, which the field and the poster already show.
  const shownTitle = title.trim() || poster.name;
  const titleFont = font ?? poster.font;
  const fonts = [poster.font, ...TITLE_FONTS.filter((id) => id !== poster.font)];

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
        style={{ '--wash': poster.wash } as CSSProperties}
      >
        <SiteNav logoRef={logoRef} hat={christmas} />
        <main>
          <h1 className="sr-only">{t.heading}</h1>
          <form onSubmit={submit} data-leave="40">
            <input
              className="create-title"
              value={title}
              aria-label={t.title}
              placeholder={poster.name}
              maxLength={TITLE_MAX}
              enterKeyHint="done"
              autoComplete="off"
              style={
                {
                  fontFamily: FONTS[titleFont].family,
                  fontWeight: FONTS[titleFont].weight,
                  '--fit': FIELD_WIDTH[titleFont] * titleScale(shownTitle),
                } as CSSProperties
              }
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                // Enter finishes the name; it shouldn't send the invite. An IME uses it to commit.
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.currentTarget.blur();
              }}
            />
            <div className="create-fonts" role="group" aria-label={t.fonts}>
              {fonts.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-label={t.fontNames[id]}
                  title={t.fontNames[id]}
                  aria-pressed={id === titleFont}
                  style={{ fontFamily: FONTS[id].family, fontWeight: FONTS[id].weight }}
                  onClick={() => setFont(parseTitleFont(id === poster.font ? null : id))}
                >
                  Aa
                </button>
              ))}
            </div>

            <div className="create-rows">
              <div className="create-row create-date">
                <CalendarDays aria-hidden="true" />
                <AppointmentPicker date={when} onDateTimeChange={setWhen} placeholder={t.date} />
                {when && (
                  <button type="button" className="create-clear" onClick={() => setWhen(undefined)}>
                    {t.clearDate}
                  </button>
                )}
              </div>
              <div className="create-row">
                <MapPinned aria-hidden="true" />
                <p>
                  {t.where}
                  <small>{t.whereHint}</small>
                </p>
              </div>
              <label className="create-row create-host">
                <UserRound aria-hidden="true" />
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
            <button type="submit" className="create-start" disabled={busy}>
              {busy ? t.starting : t.start}
            </button>
          </form>

          <aside data-leave="0">
            <div className="create-poster">
              <Poster poster={poster} title={shownTitle} font={font} />
            </div>
            <div className="create-pick" role="group" aria-label={t.posters}>
              {posters.map((option) => (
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
      </div>
    </LocaleProvider>
  );
}
