/**
 * NYU events adapter. Reads the public LiveWhale JSON feed behind events.nyu.edu for the
 * next 14 days and keeps the in-person NYC events that give out food.
 *
 * The feed mixes public talks with club meetings only students may enter, so each kept row
 * says who may attend. Like Parks, the rules lean toward leaving an event out: a pin that
 * sends someone to a closed room or to Florence costs more trust than a missing one.
 * @module services/free-events/nyu-events
 */

import { z } from "zod";
import { decodeEntities, isInNyc, PRICE } from "./shared.js";
import type {
  FreeEventAudience,
  FreeEventRow,
  FreeEventSource,
  SourceFetchResult,
} from "./types.js";

export const NYU_EVENTS_SOURCE = "nyu-events";
export const NYU_EVENTS_URL_BASE = "https://events.nyu.edu/live/json/events";

/** LiveWhale caps one query at `max` rows, 100 per page. */
const MAX_ROWS = 1000;
const MAX_PAGES = 20;
const WINDOW_DAYS = 14;
const RESPONSE_FIELDS = "description,location,tags,event_types,group_title,status,summary";
const FETCH_TIMEOUT_MS = 30_000;
const USER_AGENT = "where2meet-free-events (+https://www.where2meet.org)";

const flag = z.union([z.number(), z.boolean()]).nullish();

const NyuRowSchema = z.object({
  id: z.number().int(),
  title: z.string().min(1),
  url: z.string().min(1),
  // Only an offset makes the wall-clock time an instant; a row without one is left out.
  date_iso: z.string().regex(/(Z|[+-]\d{2}:\d{2})$/),
  date2_iso: z.string().nullish(),
  date_ts: z.number().int().nullish(),
  is_all_day: flag,
  is_canceled: flag,
  is_online: flag,
  summary: z.string().nullish(),
  description: z.string().nullish(),
  cost: z.string().nullish(),
  // The feed sometimes sends a bare room number as the location.
  location: z.union([z.string(), z.number()]).nullish(),
  location_latitude: z.number().nullish(),
  location_longitude: z.number().nullish(),
  event_types: z.array(z.string()).nullish(),
  group_title: z.string().nullish(),
});
type NyuRow = z.infer<typeof NyuRowSchema>;

const PageSchema = z.object({
  meta: z.object({ total_results: z.number().optional() }).optional(),
  links: z.object({ next: z.string().nullish() }).optional(),
  data: z.array(z.unknown()),
});

const CANCELLED = /^\s*cancell?ed\b\s*:?\s*/i;
const ONLINE_LOCATION = /^\s*(online|zoom|virtual|remote)\b/i;
/** NYU's other campuses and sites post on the same feed; their rows have no NYC venue. */
const OTHER_CAMPUS =
  /\b(shanghai|abu dhabi|florence|london|paris|madrid|berlin|prague|accra|sydney|tel aviv|buenos aires|washington,? d\.?c)\b/i;

const FREE_FOOD_TYPE = "Free Food";
const FREE_TYPE = "Free";
const PUBLIC_TYPE = "Open to the Public";

const FOOD =
  /\b(snacks?|refreshments?|pizza|lunch|breakfast|dinner|food|treats?|cookies?|bagels?|boba|donuts?|doughnuts?|desserts?|catered|catering|hot cocoa|hot chocolate|cider|tacos?|potluck)\b/i;
/** A food word only counts in a sentence that says the food is given out. */
const FOOD_GIVEN = /\b(served|provided|complimentary|free|enjoy|included|will be|grab)\b/i;
/** Food the visitor brings, donates or buys, or a waiver's allergen clause, is not free food. */
const FOOD_NOT_GIVEN = /\b(bring|donat\w*|drives?|sold|purchase|for sale|allergen\w*)\b/i;

const PUBLIC_TEXT = /\bopen to the public\b/i;
/** These beat a public tag. "All are welcome" is not public: clubs say it to all students. */
const AFFILIATES_ONLY = [
  /\bnyu id (is )?required\b/i,
  /\bnyu students only\b/i,
  /\bmembers only\b/i,
  /\bby invitation\b/i,
];

/** Block tags end a sentence; other tags vanish. */
function htmlToText(html: string | null | undefined): string {
  if (!html) {
    return "";
  }
  const text = html.replace(/<\/?(p|br|div|li|h\d)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, " ");
  return decodeEntities(text).replace(/[ \t\u00a0]+/g, " ");
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function offersFood(text: string): boolean {
  return text
    .split(/[.!?\n]+/)
    .some(
      (sentence) =>
        FOOD.test(sentence) && FOOD_GIVEN.test(sentence) && !FOOD_NOT_GIVEN.test(sentence)
    );
}

function audienceOf(types: string[], text: string): FreeEventAudience {
  if (AFFILIATES_ONLY.some((pattern) => pattern.test(text))) {
    return "affiliates";
  }
  return types.includes(PUBLIC_TYPE) || PUBLIC_TEXT.test(text) ? "public" : "affiliates";
}

/** A point must be in NYC; with no point, the text must name a place and no other campus. */
function placeOf(
  row: NyuRow,
  location: string,
  title: string
): { lat: number | null; lng: number | null } | null {
  const lat = row.location_latitude;
  const lng = row.location_longitude;
  if (lat != null && lng != null) {
    return isInNyc(lat, lng) ? { lat, lng } : null;
  }
  const named = [location, title, row.group_title ?? ""];
  if (!location || named.some((text) => OTHER_CAMPUS.test(text))) {
    return null;
  }
  return { lat: null, lng: null };
}

function httpsUrl(raw: string): string | null {
  const text = decodeEntities(raw)
    .trim()
    .replace(/^http:\/\//i, "https://");
  return URL.canParse(text) && text.startsWith("https://") && text.length <= 1024 ? text : null;
}

/**
 * Maps one feed row to an event row, or null when a rule leaves it out.
 * @param row - One validated feed row
 * @returns The row to store, or null
 */
export function mapNyuRow(row: NyuRow): FreeEventRow | null {
  const rawTitle = oneLine(decodeEntities(row.title));
  const location = oneLine(htmlToText(String(row.location ?? "")));
  if (row.is_online || ONLINE_LOCATION.test(location)) {
    return null;
  }
  // An all-day row is an exhibition or a deadline, not a time to show up.
  if (row.is_all_day) {
    return null;
  }
  const place = placeOf(row, location, rawTitle);
  if (!place) {
    return null;
  }
  const types = (row.event_types ?? []).map((type) => type.trim());
  const text = [rawTitle, htmlToText(row.summary), htmlToText(row.description)].join("\n");
  if (!types.includes(FREE_FOOD_TYPE) && !offersFood(text)) {
    return null;
  }
  if (!types.includes(FREE_TYPE) && (PRICE.test(text) || PRICE.test(row.cost ?? ""))) {
    return null;
  }
  const startsAt = new Date(row.date_iso);
  const endsAt = row.date2_iso ? new Date(row.date2_iso) : null;
  const url = httpsUrl(row.url);
  const title = rawTitle.replace(CANCELLED, "").slice(0, 255);
  if (Number.isNaN(startsAt.getTime()) || (endsAt && Number.isNaN(endsAt.getTime())) || !url) {
    return null;
  }
  if (!title) {
    return null;
  }
  const startTs = row.date_ts ?? Math.floor(startsAt.getTime() / 1000);
  return {
    // A repeating event shares one id across dates, so the start tells the instances apart.
    sourceId: `${String(row.id)}-${String(startTs)}`,
    title,
    startsAt,
    endsAt,
    venueName: location ? location.slice(0, 255) : null,
    placeId: null,
    lat: place.lat,
    lng: place.lng,
    kind: "free-food",
    audience: audienceOf(types, text),
    url,
    // Kept rather than dropped so the ingest hides a row stored before the cancellation.
    cancelled: Boolean(row.is_canceled) || CANCELLED.test(rawTitle),
  };
}

/**
 * Maps the feed's rows, from every page, to event rows.
 * @param raw - The concatenated `data` arrays of the feed's pages
 * @returns The free food rows to store and how many listings were left out
 * @throws Error when the input is not a list, which means the feed changed shape
 */
export function mapNyuEvents(raw: unknown): SourceFetchResult {
  if (!Array.isArray(raw)) {
    throw new Error("NYU events data is not a list");
  }
  const rows: FreeEventRow[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const parsed = NyuRowSchema.safeParse(item);
    const row = parsed.success ? mapNyuRow(parsed.data) : null;
    if (!row || seen.has(row.sourceId)) {
      continue;
    }
    seen.add(row.sourceId);
    rows.push(row);
  }
  return { rows, skipped: raw.length - rows.length };
}

const nyDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Builds the feed URL for today through 14 days ahead, by New York's calendar.
 * @param base - Feed base, without the query path
 * @param now - The instant that decides "today"
 * @returns The first page's URL
 */
export function nyuEventsUrl(base: string, now: Date): string {
  const start = nyDate.format(now);
  const [y, m, d] = start.split("-").map(Number);
  const end = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + WINDOW_DAYS))
    .toISOString()
    .slice(0, 10);
  return `${base}/start_date/${start}/end_date/${end}/max/${String(MAX_ROWS)}/response_fields/${RESPONSE_FIELDS}`;
}

async function fetchPage(url: string): Promise<z.infer<typeof PageSchema>> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`NYU events answered ${String(response.status)}`);
  }
  const parsed = PageSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("NYU events page is not { links, data }");
  }
  return parsed.data;
}

/**
 * Reads every page of the feed, following `links.next`.
 * @param firstUrl - The first page's URL
 * @returns The rows of all pages, in order
 * @throws Error past MAX_PAGES, when a next link leaves the feed's host, or at the row cap
 */
export async function fetchNyuPages(firstUrl: string): Promise<unknown[]> {
  const origin = new URL(firstUrl).origin;
  const data: unknown[] = [];
  let url: string | null = firstUrl;
  for (let page = 1; url; page++) {
    if (page > MAX_PAGES) {
      throw new Error(`NYU events has more than ${String(MAX_PAGES)} pages; raise the limit`);
    }
    const body = await fetchPage(url);
    data.push(...body.data);
    if ((body.meta?.total_results ?? 0) >= MAX_ROWS) {
      throw new Error(`NYU events hit the ${String(MAX_ROWS)} row cap; shorten the window`);
    }
    const next = body.links?.next;
    url = next ? new URL(next, url).toString() : null;
    if (url && new URL(url).origin !== origin) {
      throw new Error(`NYU events linked to another host: ${url}`);
    }
  }
  return data;
}

/**
 * Builds the NYU events source.
 * @param base - Feed base URL; tests and drills point it elsewhere
 * @returns The source the ingest job runs
 */
export function nyuEventsSource(base: string = NYU_EVENTS_URL_BASE): FreeEventSource {
  return {
    name: NYU_EVENTS_SOURCE,
    async fetchRows() {
      return mapNyuEvents(await fetchNyuPages(nyuEventsUrl(base, new Date())));
    },
  };
}
