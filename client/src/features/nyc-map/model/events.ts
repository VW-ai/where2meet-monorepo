/** Free NYC events from `GET /api/free-events`, as pins on an event theme's map. */

/** The kinds the API serves. A theme names one in its `events` field. */
export const EVENT_KINDS = ['free-food', 'hackathon', 'free-talk'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

/** NYC times read the same on the server and in any visitor's browser. */
export const NYC_TIME_ZONE = 'America/New_York';

export interface EventPin {
  id: string;
  title: string;
  venueName: string | null;
  placeId: string | null;
  lat: number;
  lng: number;
  /** ISO 8601. */
  startsAt: string;
  endsAt: string | null;
  url: string;
  source: string;
  /** Listed for a university's own students and staff, so an ID may be needed to get in. */
  nyuOnly: boolean;
}

/** What an event theme renders from. `now` lets the browser hydrate with the server's clock. */
export type EventFeed =
  | { status: 'ok'; pins: EventPin[]; now: string }
  | { status: 'failed'; now: string };

export type EventRange = 'today' | 'week';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The API's rows that can go on the map: a row with no coordinates, a bad field, or an
 * end already past is left out. An event with no end counts as over once it starts, as
 * the API counts it.
 */
export function eventPins(rows: readonly unknown[], now: Date): EventPin[] {
  return rows.flatMap((row): EventPin[] => {
    const pin = toPin(row);
    return pin && !hasEnded(pin, now) ? [pin] : [];
  });
}

export function hasEnded(pin: Pick<EventPin, 'startsAt' | 'endsAt'>, now: Date): boolean {
  return new Date(pin.endsAt ?? pin.startsAt) < now;
}

/** Today means the rest of today in New York; this week, the next seven days. */
export function inRange(pins: readonly EventPin[], range: EventRange, now: Date): EventPin[] {
  if (range === 'week') {
    const end = now.getTime() + WEEK_MS;
    return pins.filter((pin) => new Date(pin.startsAt).getTime() < end);
  }
  const today = nycDate(now);
  return pins.filter((pin) => nycDate(new Date(pin.startsAt)) <= today);
}

/** When an event runs, in New York time, as "Today, 4:00 PM – 6:00 PM" or "Wed, Dec 2, 6:00 PM". */
export function formatWhen(pin: Pick<EventPin, 'startsAt' | 'endsAt'>, now: Date): string {
  const start = new Date(pin.startsAt);
  const days = dayNumber(start) - dayNumber(now);
  const day =
    days <= 0
      ? 'Today'
      : days === 1
        ? 'Tomorrow'
        : new Intl.DateTimeFormat('en-US', {
            timeZone: NYC_TIME_ZONE,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          })
            .format(start)
            .replace(/\s/g, ' ');
  const end = pin.endsAt ? new Date(pin.endsAt) : null;
  if (!end || nycDate(end) !== nycDate(start)) return `${day}, ${clock(start)}`;
  return `${day}, ${clock(start)} – ${clock(end)}`;
}

/**
 * "6:00 PM" with plain spaces. Node and browsers put different Unicode spaces in
 * formatted times, and the server's text must match the browser's when React hydrates.
 */
function clock(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: NYC_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
  })
    .format(date)
    .replace(/\s/g, ' ');
}

const SOURCE_NAMES: Record<string, string> = {
  'nyu-events': 'NYU Engage',
  'nyc-parks': 'NYC Parks',
};

/** The site an event's link opens, for the card's source link. */
export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? 'the listing';
}

/** YYYY-MM-DD in New York, which sorts as a string. */
function nycDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: NYC_TIME_ZONE }).format(date);
}

function dayNumber(date: Date): number {
  return Date.parse(`${nycDate(date)}T00:00:00Z`) / (24 * 60 * 60 * 1000);
}

function toPin(row: unknown): EventPin | null {
  if (typeof row !== 'object' || row === null) return null;
  const r = row as Record<string, unknown>;
  const { id, title, startsAt, endsAt, venueName, placeId, lat, lng, url, source, audience } = r;
  if (typeof id !== 'string' || typeof title !== 'string' || !title.trim()) return null;
  if (typeof startsAt !== 'string' || Number.isNaN(Date.parse(startsAt))) return null;
  if (endsAt !== null && (typeof endsAt !== 'string' || Number.isNaN(Date.parse(endsAt))))
    return null;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (typeof url !== 'string' || !url.startsWith('https://')) return null;
  return {
    id,
    title: title.trim(),
    venueName: typeof venueName === 'string' && venueName.trim() ? venueName.trim() : null,
    placeId: typeof placeId === 'string' ? placeId : null,
    lat,
    lng,
    startsAt,
    endsAt,
    url,
    source: typeof source === 'string' ? source : '',
    nyuOnly: audience === 'affiliates',
  };
}
