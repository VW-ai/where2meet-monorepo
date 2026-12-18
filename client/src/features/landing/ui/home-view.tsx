'use client';

import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './site-nav.css';
import './home.css';
import './christmas.css';
import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { CreditLine } from '@/features/blog/ui/photo-figure';
import { useHomeMapProvider } from '@/features/landing/hooks/use-home-map-provider';
import { pinnedProgress, useScrollProgress } from '@/features/landing/hooks/use-scroll-progress';
import { CREATE_PATH } from '@/features/landing/model/plan-seed';
import { RecentPlans } from '@/features/meeting/ui/recent-plans';
import { findPoster, type PosterId } from '@/features/poster/model/posters';
import { Poster } from '@/features/poster/ui/poster';
import {
  defineMessages,
  LANGUAGE_TAGS,
  localeFor,
  LocaleProvider,
  useMessages,
} from '@/shared/lib/i18n';
import { HomePhones, PEOPLE_COLORS, storyMessages } from './home-phones';
import { ChristmasTree, SnowBank, Snowfall } from './christmas';
import { HomeTicket, TICKETS, type TicketId } from './home-ticket';
import { NycEntry } from './nyc-entry';
import { OpenInvitation } from './open-invitation';
import { SiteFooter } from './site-footer';
import { SiteNav } from './site-nav';

const messages = defineMessages({
  en: {
    headline: 'Plan it together.',
    headlineAccent: 'Find the spot.',
    sub: "Everyone drops where they're coming from on one shared map. Then you pick the place together.",
    xmasSub:
      "Holiday drinks, a gift swap, a skate. Everyone drops where they're coming from, then you pick the place together.",
    start: 'Plan a meetup',
    guides: 'Explore NYC guides',
    plan: (name: string) => `Plan: ${name}`,
    mapData: 'Map data',
  },
  zh: {
    headline: '一起计划，',
    headlineAccent: '一起找地方。',
    sub: '每个人在同一张地图上标出自己从哪里出发，再一起选地方。',
    xmasSub: '圣诞聚餐、交换礼物、一起滑冰。每个人标出自己从哪里出发，再一起选地方。',
    start: '计划一次见面',
    guides: '看看纽约指南',
    plan: (name: string) => `计划：${name}`,
    mapData: '地图数据',
  },
});

/**
 * Around the headline on a wide screen: left and top in %, width in px. Posters are plans
 * still looking for a place; tickets are plans that have one.
 */
const FLOATS: readonly [PosterId | TicketId, number, number, number][] = [
  ['dinner', 15, 10, 176],
  ['ramen', 32, -3, 170],
  ['date', 4, 40, 118],
  ['hoops', 14.5, 56, 176],
  ['lunch', 28, 86, 140],
  ['run', 67, -1, 150],
  ['games', 83, 8, 140],
  ['bday', 75, 38, 128],
  ['drinks', 82, 59, 176],
  ['coffee', 66, 84, 150],
];

const XMAS_FLOATS: typeof FLOATS = [
  ['eve', 15, 10, 176],
  ['sweater', 32, -3, 170],
  ['skate', 4, 40, 118],
  ['snowday', 14.5, 56, 176],
  ['cocoa', 28, 86, 140],
  ['santa', 67, -1, 150],
  ['nye', 83, 8, 140],
  ['cookies', 75, 38, 128],
  ['tavern', 82, 59, 176],
  ['tree', 66, 84, 150],
];

/** The fan under the phone headline: offset from the middle and width in px, tilt in degrees. */
const FAN: readonly [PosterId | TicketId, number, number, number][] = [
  ['date', -225, 112, -9],
  ['dinner', -133, 124, -4],
  ['ramen', -62, 124, 0],
  ['hoops', 9, 124, 4],
  ['games', 111, 112, 9],
];

const XMAS_FAN: typeof FAN = [
  ['skate', -225, 112, -9],
  ['tavern', -133, 124, -4],
  ['tree', -62, 124, 0],
  ['snowday', 9, 124, 4],
  ['santa', 111, 112, 9],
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

function isTicket(id: PosterId | TicketId): id is TicketId {
  return Object.hasOwn(TICKETS, id);
}

const PHOTO_CREDITS = [
  ...Object.values(TICKETS).map(({ venue, credit }) => ({ name: venue, credit })),
  ...FLOATS.flatMap(([id]) => {
    const poster = isTicket(id) ? null : findPoster(id);
    return poster?.kind === 'photo' ? [poster] : [];
  }),
];

/** A plan around the headline. It opens the create page with the same poster or name. */
function PlanCard({
  id,
  width,
  style,
}: {
  id: PosterId | TicketId;
  width: number;
  style: CSSProperties;
}) {
  const t = useMessages(messages);
  if (isTicket(id)) {
    const { title } = TICKETS[id];
    return (
      <Link
        href={`${CREATE_PATH}?title=${encodeURIComponent(title)}`}
        prefetch={false}
        aria-label={t.plan(title)}
        className="home-card"
        data-ticket=""
        style={style}
      >
        <HomeTicket id={id} width={width} colors={PEOPLE_COLORS} />
      </Link>
    );
  }
  const poster = findPoster(id)!;
  return (
    <Link
      href={`${CREATE_PATH}?poster=${id}`}
      prefetch={false}
      aria-label={t.plan(poster.name)}
      className="home-card"
      style={{ ...style, width }}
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

/** Where the friends end up, in % of the hero. It sits on Union Square on the map. */
const SPOT = { x: 50, y: 62 };

/** A route hangs a little, like a string of lights. */
function wire(x: number, y: number) {
  return `M${x} ${y}Q${(x + SPOT.x) / 2} ${(y + SPOT.y) / 2 + 7} ${SPOT.x} ${SPOT.y}`;
}

function Pin({ x, y, className = '' }: { x: number; y: number; className?: string }) {
  return (
    <svg
      className={`home-pin ${className}`}
      viewBox="0 0 18 24"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      <path d="M9 24C3 16 0 13 0 9a9 9 0 0 1 18 0c0 4-3 7-9 15Z" fill="#d63d47" />
      <circle cx="9" cy="9" r="3.2" fill="#fff" />
    </svg>
  );
}

/**
 * The map behind the headline on a wide screen. As the page scrolls, each friend's route
 * draws itself to one spot, and then the friends walk there.
 */
function HeroMap({ christmas }: { christmas: boolean }) {
  return (
    <div className="home-canvas" aria-hidden="true">
      <div className="home-map" />
      <svg className="home-routes" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
        {PEOPLE.map(([name, , x, y]) => (
          <g key={name} style={{ transformOrigin: `${SPOT.x}px ${SPOT.y}px` }}>
            <path
              d={christmas ? wire(x, y) : `M${x} ${y}L${SPOT.x} ${SPOT.y}`}
              stroke={PEOPLE_COLORS[name]}
              style={{ transformOrigin: `${x}px ${y}px` }}
            />
            {christmas &&
              ['glow', 'bulb', 'bulb-gold'].map((part) => (
                <path
                  key={part}
                  className={`xmas-${part}`}
                  d={wire(x, y)}
                  stroke={part === 'bulb-gold' ? '#ffc94d' : PEOPLE_COLORS[name]}
                  style={{ transformOrigin: `${x}px ${y}px` }}
                />
              ))}
          </g>
        ))}
      </svg>
      {PINS.map(([x, y]) => (
        <Pin key={x} x={x} y={y} />
      ))}
      {christmas ? (
        <ChristmasTree x={SPOT.x} y={SPOT.y} />
      ) : (
        <Pin {...SPOT} className="home-spot" />
      )}
      <div className="home-result" style={{ left: `${SPOT.x}%`, top: `${SPOT.y}%` }}>
        <HomeTicket id={christmas ? 'market' : 'picnic'} width={200} colors={PEOPLE_COLORS} />
      </div>
      {PEOPLE.map(([name, minutes, x, y], index) => (
        <div
          key={name}
          className="home-person"
          data-flip={x > 50 || undefined}
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              '--dx': SPOT.x - x,
              '--dy': SPOT.y - y,
              '--seat': index - (PEOPLE.length - 1) / 2,
            } as CSSProperties
          }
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

/** The home page, in its holiday look with `christmas`. `children` are the city guides, rendered on the server. */
export function HomeView({
  children,
  christmas = false,
}: {
  children: ReactNode;
  christmas?: boolean;
}) {
  const locale = localeFor(useHomeMapProvider());
  const t = messages[locale];
  const story = storyMessages[locale];
  const storyRef = useScrollProgress<HTMLDivElement>(pinnedProgress);
  return (
    <LocaleProvider locale={locale}>
      <div className="home" data-christmas={christmas || undefined} lang={LANGUAGE_TAGS[locale]}>
        <header>
          <SiteNav hat={christmas} />
        </header>
        <main>
          <div ref={storyRef} className="home-story">
            <section className="home-hero">
              <HeroMap christmas={christmas} />
              {christmas && <Snowfall />}
              <div className="home-pitch">
                <h1>
                  {t.headline} <span>{t.headlineAccent}</span>
                </h1>
                <p>{christmas ? t.xmasSub : t.sub}</p>
                <Link href={CREATE_PATH} className="home-cta">
                  {t.start}
                </Link>
                <Link href="/blog/new-york" className="home-alt">
                  {t.guides} <span aria-hidden="true">→</span>
                </Link>
              </div>
              <div className="home-floats">
                {(christmas ? XMAS_FLOATS : FLOATS).map(([id, left, top, width]) => (
                  <PlanCard
                    key={id}
                    id={id}
                    width={width}
                    style={
                      {
                        left: `${left}%`,
                        top: `${top}%`,
                        '--dx': left - 45,
                        '--dy': top - 45,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
              <div className="home-fan">
                {(christmas ? XMAS_FAN : FAN).map(([id, offset, width, tilt]) => (
                  <PlanCard
                    key={id}
                    id={id}
                    width={width}
                    style={{
                      left: `calc(50% + ${offset}px)`,
                      zIndex: 10 - Math.abs(tilt),
                      transform: `translateY(${Math.abs(tilt) * 3.5}px) rotate(${tilt}deg)`,
                    }}
                  />
                ))}
              </div>
              <div className="home-scene-text home-scene-drop">
                <h2>{story.dropTitle}</h2>
                <p>{story.dropText}</p>
              </div>
              <div className="home-scene-text home-scene-pick">
                <h2>{story.pickTitle}</h2>
                <p>{story.pickText}</p>
              </div>
              <Link href={CREATE_PATH} className="home-cta home-scene-cta">
                {t.start}
              </Link>
            </section>
          </div>

          {christmas && <SnowBank />}
          <HomePhones start={t.start} christmas={christmas} />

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
          {PHOTO_CREDITS.map(({ name, credit }, index) => (
            <span key={index}>
              {name}: <CreditLine credit={credit} />.{' '}
            </span>
          ))}
        </p>
      </div>
    </LocaleProvider>
  );
}
