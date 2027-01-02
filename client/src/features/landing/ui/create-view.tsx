'use client';

import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@/features/poster/ui/fonts';
import './site-nav.css';
import './create.css';
import './christmas.css';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { CalendarDays, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { useCreateMeetup } from '@/features/landing/hooks/use-create-meetup';
import { useHomeMapProvider } from '@/features/landing/hooks/use-home-map-provider';
import { readPlanSeed, type PlanSeed } from '@/features/landing/model/plan-seed';
import { lastPlan, type RecentPlan } from '@/features/meeting/model/recent-plans';
import { usePortalStore } from '@/features/portal/model/portal-store';
import { analyticsEvents } from '@/lib/analytics/events';
import {
  catPosterFor,
  findPoster,
  FONTS,
  titleScale,
  type FontId,
} from '@/features/poster/model/posters';
import { defineMessages, LANGUAGE_TAGS, localeFor, LocaleProvider } from '@/shared/lib/i18n';
import { browserTimeZone } from '@/shared/lib/meeting-times';
import { defaultTitle } from '@/shared/lib/meetup-title';
import { AppointmentPicker } from '@/shared/ui/appointment-picker';
import { LocationField } from '@/shared/ui/location-field';
import { Snowfall } from './christmas';
import { CreateCat, CreatePaws } from './create-cat';
import { CreateMap } from './create-map';
import { SiteNav } from './site-nav';

const TITLE_MAX = 100;
const NAME_MAX = 50;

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
    titlePlaceholder: 'What’s the plan?',
    date: 'Pick a date, or decide later',
    clearDate: 'Decide later',
    host: 'Your name',
    hostedByYou: 'Hosted by you',
    hostedBy: 'Hosted by',
    from: 'Where are you coming from?',
    pickAddress: 'Pick an address from the suggestions, or clear it to add it later.',
    start: 'Start and share the link',
    starting: 'Starting…',
    resume: (title: string) => `Continue “${title}”`,
    failed: "We couldn't create your meetup. Check your connection and try again.",
    mapData: 'Map data',
  },
  zh: {
    heading: '计划一次见面',
    title: '见面名称',
    titlePlaceholder: '这次见面做什么？',
    date: '选个日期，或者之后再定',
    clearDate: '之后再定',
    host: '你的名字',
    hostedByYou: '由你发起',
    hostedBy: '发起人',
    from: '你从哪里出发？',
    pickAddress: '请从建议里选一个地址，或者先清空，之后再添加。',
    start: '开始并分享链接',
    starting: '正在创建…',
    resume: (title: string) => `继续“${title}”`,
    failed: '没能创建见面。请检查网络后重试。',
    mapData: '地图数据',
  },
});

/** The cat holds the form. What it carries follows the title, and so does the invite's poster. */
export function CreateView({ christmas = false }: { christmas?: boolean }) {
  const mapProvider = useHomeMapProvider();
  const locale = localeFor(mapProvider);
  const t = messages[locale];
  const user = useAuthStore((state) => state.user);
  const leaving = usePortalStore((state) => state.status === 'running');
  const { create, busy, failed } = useCreateMeetup();
  const catRef = useRef<SVGSVGElement>(null);
  const walkerRef = useRef<SVGGElement>(null);

  const [seed, setSeed] = useState<PlanSeed>({});
  const [title, setTitle] = useState('');
  const [typed, setTyped] = useState(false);
  const [when, setWhen] = useState<Date>();
  const [name, setName] = useState('');
  const [from, setFrom] = useState({ address: '', placeId: '' });
  const [fromError, setFromError] = useState<string | null>(null);
  const [last, setLast] = useState<RecentPlan | null>(null);

  useEffect(() => setLast(lastPlan()), []);

  // Read after mount, because the page is prerendered without its query.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = readPlanSeed(params);
    setSeed(next);
    setTitle(next.title ?? findPoster(params.get('poster'))?.name ?? '');
    if (next.time) setWhen(new Date(next.time));
  }, []);

  useEffect(() => {
    if (!user) return;
    const { name: userName, defaultAddress: address, defaultPlaceId: placeId } = user;
    if (userName) setName((current) => current || userName.slice(0, NAME_MAX));
    if (address && placeId) {
      setFrom((current) => (current.address ? current : { address, placeId }));
    }
  }, [user]);

  const poster = catPosterFor(title, christmas);
  const { family, weight } = FONTS[poster.font];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = from.address.trim();
    if (address && !from.placeId) {
      setFromError(t.pickAddress);
      analyticsEvents.createBlocked('address_not_picked');
      return;
    }
    void create(
      {
        title: title.trim() || defaultTitle(name.trim(), when, locale),
        ...(when && { meetingTime: when.toISOString(), meetingTimeZone: browserTimeZone() }),
        mapProvider,
        poster: poster.id,
      },
      { name: name.trim(), address, placeId: from.placeId },
      seed,
      catRef.current
    );
  };

  return (
    <LocaleProvider locale={locale}>
      <div
        className="create"
        lang={LANGUAGE_TAGS[locale]}
        data-christmas={christmas || undefined}
        data-portal-leaving={leaving || undefined}
      >
        <CreateMap poster={poster} walkerRef={walkerRef} />
        {christmas && (
          <div className="create-snow" aria-hidden="true">
            <Snowfall />
          </div>
        )}
        <SiteNav hat={christmas} />
        <main>
          <h1 className="sr-only">{t.heading}</h1>
          <CreateCat catRef={catRef} prop={poster.prop} dropIn={typed} walkerRef={walkerRef} />
          <form onSubmit={submit} data-leave="40">
            <CreatePaws />
            <input
              className="create-title"
              value={title}
              aria-label={t.title}
              placeholder={t.titlePlaceholder}
              maxLength={TITLE_MAX}
              enterKeyHint="done"
              autoComplete="off"
              style={
                title
                  ? ({
                      fontFamily: family,
                      // The fallback Chinese font needs the weight the display fonts have built in.
                      fontWeight: /[\u3400-\u9fff]/.test(title) ? 600 : weight,
                      textTransform: poster.textCase,
                      '--fit': FIELD_WIDTH[poster.font] * titleScale(title),
                    } as CSSProperties)
                  : undefined
              }
              onChange={(event) => {
                setTitle(event.target.value);
                setTyped(true);
              }}
              onKeyDown={(event) => {
                // Enter finishes the name; it shouldn't send the invite. An IME uses it to commit.
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.currentTarget.blur();
              }}
            />
            <div className="create-row create-date">
              <CalendarDays aria-hidden="true" />
              <AppointmentPicker date={when} onDateTimeChange={setWhen} placeholder={t.date} />
              {when && (
                <button
                  type="button"
                  className="create-clear"
                  aria-label={t.clearDate}
                  title={t.clearDate}
                  onClick={() => setWhen(undefined)}
                >
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
            <label className="create-row create-host" data-filled={name !== '' || undefined}>
              <UserRound aria-hidden="true" />
              <span aria-hidden="true">{t.hostedBy}</span>
              <input
                value={name}
                aria-label={t.host}
                placeholder={t.hostedByYou}
                maxLength={NAME_MAX}
                autoComplete="given-name"
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <div className="create-row create-from">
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
                placeholder={t.from}
                provider={mapProvider}
                onLookup={analyticsEvents.addressLookup}
                onLocated={analyticsEvents.locateMe}
              />
            </div>
            {(fromError || failed) && (
              <p role="alert" className="create-error">
                {fromError ?? t.failed}
              </p>
            )}
            <button type="submit" className="create-start" disabled={busy}>
              {busy ? t.starting : t.start}
            </button>
            {last && (
              <Link href={`/meet/${last.id}`} className="create-resume">
                {t.resume(last.title)}
              </Link>
            )}
          </form>
        </main>
        <p className="create-credit">
          {t.mapData} ©{' '}
          <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>
        </p>
      </div>
    </LocaleProvider>
  );
}
