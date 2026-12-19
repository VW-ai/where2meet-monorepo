import Link from 'next/link';
import { Beer, Flame, Heart, Leaf, Soup, ThumbsUp, TreePine, type LucideIcon } from 'lucide-react';
import { risingProgress, useScrollProgress } from '@/features/landing/hooks/use-scroll-progress';
import { CREATE_PATH } from '@/features/landing/model/plan-seed';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { ChristmasTree } from './christmas';

export const PEOPLE_COLORS: Record<string, string> = {
  Sam: '#ff6b6b',
  Mia: '#a86fd8',
  Leo: '#4d96ff',
  Jay: '#6bcb77',
  Ana: '#f4a31d',
  Kai: '#ef6aa6',
  Ben: '#f4a31d',
};

export const storyMessages = defineMessages({
  en: {
    dropTitle: "Drop where you're coming from",
    dropText: 'Everyone adds their spot from one link. No app, no sign-up.',
    pickTitle: 'Pick the place together',
    pickText: 'Vote on spots and see how far each one is for everyone.',
  },
  zh: {
    dropTitle: '标出你从哪里出发',
    dropText: '打开一个链接，每个人填上自己的位置。不用下载，不用注册。',
    pickTitle: '一起选地方',
    pickText: '给喜欢的地方投票，看看每个地方离大家有多远。',
  },
});

/** Friends on the phone's map: x and y in the 390 × 380 scene, all heading for the voted pin. */
const FRIENDS: readonly [string, string, number, number][] = [
  ['Sam', 'Chelsea', 40, 40],
  ['Mia', 'Gramercy', 360, 184],
  ['Leo', 'West Village', 36, 300],
  ['Jay', 'East Village', 356, 312],
];
const VOTED = { x: 172, y: 170 };
const PLACES = [VOTED, { x: 232, y: 226 }, { x: 150, y: 232 }];

function Face({ name }: { name: string }) {
  return <i style={{ background: PEOPLE_COLORS[name] }}>{name[0]}</i>;
}

function MapScreen({ christmas }: { christmas: boolean }) {
  return (
    <div className="home-phone">
      <div className="home-phone-bar">
        <p>
          <b>{christmas ? 'Holiday market' : 'Ramen night'}</b>
          <small>{christmas ? 'Wed, Dec 23 · 6:00 PM' : 'Fri · 7:30 PM'}</small>
        </p>
        <div className="home-faces">
          {FRIENDS.map(([name]) => (
            <Face key={name} name={name} />
          ))}
        </div>
      </div>
      <div className="home-scene">
        <svg viewBox="0 0 390 380" fill="none">
          {FRIENDS.map(([name, , x, y]) => (
            <path
              key={name}
              d={`M${x} ${y}L${VOTED.x} ${VOTED.y}`}
              stroke={PEOPLE_COLORS[name]}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="1 6"
              style={{ transformOrigin: `${x}px ${y}px` }}
            />
          ))}
          {PLACES.slice(christmas ? 1 : 0).map(({ x, y }) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path d="M0 0c-5-7-8-9-8-13a8 8 0 0 1 16 0c0 4-3 6-8 13z" fill="#d63d47" />
              <circle cy="-13" r="2.8" fill="#fff" />
            </g>
          ))}
        </svg>
        {FRIENDS.map(([name, area, x, y]) => (
          <div
            key={name}
            className="home-person"
            data-flip={x > 195 || undefined}
            style={{ left: x, top: y }}
          >
            <Face name={name} />
            <span>
              {name} · {area}
            </span>
          </div>
        ))}
        {christmas && <ChristmasTree x={(VOTED.x / 390) * 100} y={(VOTED.y / 380) * 100} />}
        <div
          className="home-vote"
          style={christmas ? { left: VOTED.x + 92, top: 92 } : { left: VOTED.x, top: VOTED.y - 30 }}
        >
          {christmas ? 'Union Sq Holiday Market' : 'Union Sq Greenmarket'}
          <small>Mia, Leo, Jay voted</small>
        </div>
      </div>
      <div className="home-phone-foot">
        <b>4 of 5 are in</b>
        <span>Waiting on Ana</span>
      </div>
    </div>
  );
}

function Reaction({ icon: Icon, count }: { icon: LucideIcon; count: number }) {
  return (
    <span>
      <Icon aria-hidden="true" />
      {count}
    </span>
  );
}

function ActivityScreen({ christmas }: { christmas: boolean }) {
  return (
    <div className="home-phone">
      <div className="home-phone-bar">
        <b>Activity</b>
      </div>
      <ul className="home-feed">
        <li>
          <Face name="Mia" />
          <div>
            <b>Mia</b> voted <b>{christmas ? 'Union Sq Holiday Market' : 'Union Sq Greenmarket'}</b>
            <p className="home-reactions">
              <Reaction icon={Heart} count={3} />
              {christmas ? (
                <Reaction icon={TreePine} count={4} />
              ) : (
                <Reaction icon={Leaf} count={1} />
              )}
            </p>
          </div>
        </li>
        <li>
          <Face name="Leo" />
          <div>
            <b>Leo</b> is in
            <p>I can be there by {christmas ? '5:45' : '7:15'}</p>
            <p className="home-reactions">
              <Reaction icon={Flame} count={2} />
            </p>
          </div>
        </li>
        <li>
          <Face name="Jay" />
          <div>
            <b>Jay</b> added <b>{christmas ? "Pete's Tavern" : 'Raku'}</b>
            <p>{christmas ? 'to warm up after?' : "if the market's closed?"}</p>
            <p className="home-reactions">
              <Reaction icon={christmas ? Beer : Soup} count={4} />
            </p>
          </div>
        </li>
        <li>
          <Face name="Sam" />
          <div>
            <b>Sam</b> voted <b>{christmas ? "Pete's Tavern" : 'Raku'}</b>
            <p className="home-reactions">
              <Reaction icon={ThumbsUp} count={2} />
            </p>
          </div>
        </li>
      </ul>
    </div>
  );
}

/** Two phone screens that show the product, on small screens only. */
export function HomePhones({ start, christmas }: { start: string; christmas: boolean }) {
  const t = useMessages(storyMessages);
  const mapRef = useScrollProgress<HTMLDivElement>(risingProgress);
  const feedRef = useScrollProgress<HTMLDivElement>(risingProgress);
  return (
    <section className="home-phones">
      <div ref={mapRef}>
        <div aria-hidden="true">
          <MapScreen christmas={christmas} />
        </div>
        <h2>{t.dropTitle}</h2>
        <p>{t.dropText}</p>
      </div>
      <div ref={feedRef}>
        <div aria-hidden="true">
          <ActivityScreen christmas={christmas} />
        </div>
        <h2>{t.pickTitle}</h2>
        <p>{t.pickText}</p>
      </div>
      <Link href={CREATE_PATH} className="home-cta">
        {start}
      </Link>
    </section>
  );
}
