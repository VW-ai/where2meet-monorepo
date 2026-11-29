import 'server-only';
import { eventPins, inRange, type EventFeed, type EventKind } from '../model/events';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
/** The API caches the feed for five minutes and the job writes once a day. */
const REVALIDATE_SECONDS = 300;
const TIMEOUT_MS = 5000;

/**
 * Every event of `kind` that has not ended, both audiences. A failed or slow API gives a
 * failed feed, so the page still renders and says the events could not load.
 */
export async function loadEventFeed(kind: EventKind, now = new Date()): Promise<EventFeed> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/free-events?kind=${kind}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const body: unknown = await response.json();
    const rows =
      typeof body === 'object' &&
      body !== null &&
      Array.isArray((body as { events?: unknown }).events)
        ? (body as { events: unknown[] }).events
        : null;
    if (!rows) throw new Error('the body has no events list');
    return { status: 'ok', pins: eventPins(rows, now), now: now.toISOString() };
  } catch (error) {
    console.error(`[nyc-map] Free events (${kind}) could not load:`, error);
    return { status: 'failed', now: now.toISOString() };
  }
}

/** The /nyc tile's line: how many events this week, or null when the feed failed. */
export function weekCount(feed: EventFeed): number | null {
  return feed.status === 'ok' ? inRange(feed.pins, 'week', new Date(feed.now)).length : null;
}
