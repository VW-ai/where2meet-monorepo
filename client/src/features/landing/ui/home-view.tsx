'use client';

import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './site-nav.css';
import './home.css';
import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { CreditLine } from '@/features/blog/ui/photo-figure';
import { useHomeMapProvider } from '@/features/landing/hooks/use-home-map-provider';
import { CREATE_PATH } from '@/features/landing/model/plan-seed';
import { RecentPlans } from '@/features/meeting/ui/recent-plans';
import { findPoster, POSTERS, type PosterId } from '@/features/poster/model/posters';
import { Poster } from '@/features/poster/ui/poster';
import {
  defineMessages,
  LANGUAGE_TAGS,
  localeFor,
  LocaleProvider,
  useMessages,
} from '@/shared/lib/i18n';
import { HomePhones, PEOPLE_COLORS } from './home-phones';
import { NycEntry } from './nyc-entry';
import { OpenInvitation } from './open-invitation';
import { SiteFooter } from './site-footer';
import { SiteNav } from './site-nav';

const messages = defineMessages({
  en: {
    headline: 'Plan it together.',
    headlineAccent: 'Find the spot.',
    sub: "Everyone drops where they're coming from on one shared map. Then you pick the place together.",
    start: 'Plan a meetup',
    guides: 'Explore NYC guides',
    plan: (name: string) => `Plan: ${name}`,
    band: "One link. Everyone's in.",
    steps: [
      ['Make the invite', 'Name it, pick a poster. Time is optional.'],
      [
        "Friends add where they're coming from",
        'They open the link in any browser. No app, no sign-up.',
      ],
      ['Pick the place together', 'Vote on spots near everyone and lock it in.'],
    ],
    takes: 'Takes 30 seconds',
    mapData: 'Map data',
  },
  zh: {
    headline: '一起计划，',
    headlineAccent: '一起找地方。',
    sub: '每个人在同一张地图上标出自己从哪里出发，再一起选地方。',
    start: '计划一次见面',
    guides: '看看纽约指南',
    plan: (name: string) => `计划：${name}`,
    band: '一个链接，大家都在。',
    steps: [
      ['做一张邀请', '起个名字，选张海报。时间可以之后再定。'],
      ['朋友填上从哪里出发', '用任何浏览器打开链接就行，不用下载，不用注册。'],
      ['一起选地方', '给离大家都近的地方投票，然后定下来。'],
    ],
    takes: '只要 30 秒',
    mapData: '地图数据',
  },
});

/** Posters around the headline on a wide screen: left and top in %, width in px. */
const FLOATS: readonly [PosterId, number, number, number][] = [
  ['book', 15, 12, 150],
  ['ramen', 32, -3, 170],
  ['date', 4, 40, 118],
  ['kbbq', 13, 62, 160],
  ['lunch', 22, 86, 140],
  ['run', 67, -1, 150],
  ['hoops', 83, 8, 140],
  ['bday', 78, 38, 128],
  ['games', 86, 64, 150],
  ['coffee', 66, 84, 150],
];

/** The fan under the phone headline: offset from the middle and width in px, tilt in degrees. */
const FAN: readonly [PosterId, number, number, number][] = [
  ['date', -225, 112, -9],
  ['book', -133, 124, -4],
  ['ramen', -62, 124, 0],
  ['bday', 9, 124, 4],
  ['games', 111, 112, 9],
];

/** Friends on the hero map: name, minutes away, left and top in %. Right-half labels face left. */
const PEOPLE: readonly [string, number, number, number][] = [
  ['Sam', 8, 7, 28],
  ['Mia', 22, 6, 58],
  ['Leo', 17, 4.5, 81],
  ['Ana', 12, 14, 94],
  ['Jay', 23, 96, 32],
  ['Kai', 11, 96, 54],
  ['Ben', 20, 88, 91],
];

const PINS: readonly [number, number][] = [
  [26.8, 43.5],
  [74, 46.5],
  [37.2, 84.5],
];

const PHOTO_CREDITS = POSTERS.flatMap((poster) => (poster.kind === 'photo' ? [poster] : []));

function posterHref(id: PosterId) {
  return `${CREATE_PATH}?poster=${id}`;
}

function PosterCard({
  id,
  className,
  style,
}: {
  id: PosterId;
  className: string;
  style: CSSProperties;
}) {
  const t = useMessages(messages);
  const poster = findPoster(id)!;
  return (
    <Link
      href={posterHref(id)}
      prefetch={false}
      aria-label={t.plan(poster.name)}
      className={className}
      style={style}
    >
      <Poster poster={poster}>
        <span className="home-minutes" aria-hidden="true">
          <i style={{ background: '#ff6b6b' }} />
          18
          <i style={{ background: '#4d96ff' }} />
          20
          <i style={{ background: '#6bcb77' }} />
          19 min
        </span>
      </Poster>
    </Link>
  );
}

function Cursor({ name, color, className }: { name: string; color: string; className: string }) {
  return (
    <div className={`home-cursor ${className}`}>
      <svg width="18" height="20" viewBox="0 0 18 20">
        <path
          d="M2 2l14 7-6 2-3 6z"
          fill={color}
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <b style={{ background: color }}>{name}</b>
    </div>
  );
}

/** The map behind the headline on a wide screen: friends, places and two live cursors. */
function HeroMap() {
  return (
    <div className="home-canvas" aria-hidden="true">
      {PINS.map(([x, y]) => (
        <svg
          key={x}
          className="home-pin"
          viewBox="0 0 18 24"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <path d="M9 24C3 16 0 13 0 9a9 9 0 0 1 18 0c0 4-3 7-9 15Z" fill="#d63d47" />
          <circle cx="9" cy="9" r="3.2" fill="#fff" />
        </svg>
      ))}
      {PEOPLE.map(([name, minutes, x, y]) => (
        <div
          key={name}
          className="home-person"
          data-flip={x > 50 || undefined}
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <i style={{ background: PEOPLE_COLORS[name] }}>{name[0]}</i>
          <span>
            {name} · {minutes} min
          </span>
        </div>
      ))}
      <Cursor name="You" color="#131517" className="home-cursor-you" />
      <Cursor name="Priya" color="#4d96ff" className="home-cursor-priya" />
    </div>
  );
}

/** The home page. `children` are the city guides, rendered on the server. */
export function HomeView({ children }: { children: ReactNode }) {
  const locale = localeFor(useHomeMapProvider());
  const t = messages[locale];
  return (
    <LocaleProvider locale={locale}>
      <div className="home" lang={LANGUAGE_TAGS[locale]}>
        <header>
          <SiteNav />
        </header>
        <main>
          <section className="home-hero">
            <HeroMap />
            <div className="home-pitch">
              <h1>
                {t.headline} <span>{t.headlineAccent}</span>
              </h1>
              <p>{t.sub}</p>
              <Link href={CREATE_PATH} className="home-cta">
                {t.start}
              </Link>
              <Link href="/blog/new-york" className="home-alt">
                {t.guides} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="home-floats">
              {FLOATS.map(([id, left, top, width]) => (
                <PosterCard
                  key={id}
                  id={id}
                  className="home-poster"
                  style={{ left: `${left}%`, top: `${top}%`, width }}
                />
              ))}
            </div>
            <div className="home-fan">
              {FAN.map(([id, offset, width, tilt]) => (
                <PosterCard
                  key={id}
                  id={id}
                  className="home-poster"
                  style={{
                    left: `calc(50% + ${offset}px)`,
                    width,
                    zIndex: 10 - Math.abs(tilt),
                    transform: `translateY(${Math.abs(tilt) * 3.5}px) rotate(${tilt}deg)`,
                  }}
                />
              ))}
            </div>
          </section>

          <HomePhones />

          <section className="home-band">
            <div>
              <h2>{t.band}</h2>
              <ol>
                {t.steps.map(([title, text], index) => (
                  <li key={title}>
                    <span aria-hidden="true">{index + 1}</span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
              <Link href={CREATE_PATH} className="home-cta">
                {t.start}
              </Link>
              <small>{t.takes}</small>
            </div>
          </section>

          <div className="home-more">
            <RecentPlans className="lg:max-w-md" />
            <OpenInvitation />
            <NycEntry />
            {children}
          </div>
        </main>
        <SiteFooter className="px-4 pb-4 pt-8" />
        <p className="home-credits">
          {t.mapData} ©{' '}
          <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.{' '}
          {PHOTO_CREDITS.map((poster) => (
            <span key={poster.id}>
              {poster.name}: <CreditLine credit={poster.credit} />.{' '}
            </span>
          ))}
        </p>
      </div>
    </LocaleProvider>
  );
}
