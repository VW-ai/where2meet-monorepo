import { planHref } from '@/features/landing/model/plan-seed';

export const DIVE_PATH = '/off-the-map';
export const PACKS_PATH = `${DIVE_PATH}/packs`;
export const NYC_DIVE_PATH = '/nyc/dive';
/** The New York pack lives at /nyc/dive, where New York players already find it. */
export const NYC_PACK = 'new-york-city';
export const ROUND_MAX_BLOCKS = 100;
export const GAME_NAME = 'Off the Map';
const SHARE_HOST = 'where2meet.org';

export const packPath = (slug: string) =>
  slug === NYC_PACK ? NYC_DIVE_PATH : `${PACKS_PATH}/${slug}`;

const BOROUGHS = ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'] as const;
export type Borough = (typeof BOROUGHS)[number];

export interface Conditions {
  minReviews?: number;
  maxReviews?: number;
  minRating?: number;
  borough?: Borough;
}

/** Where a round's answer must be, as the API's area. Country codes are ISO alpha-2. */
export type Area =
  | { kind: 'nyc' }
  | { kind: 'city'; name: string; countryCode: string }
  | { kind: 'country'; codes: string[] }
  | { kind: 'continent'; continents: string[] }
  | { kind: 'excludeCountries'; codes: string[] }
  | { kind: 'world' };

interface RoundBase {
  id: string;
  prompt: string;
  placeNoun: string;
}

/** A place round names a Google place in its area. A country round picks from its choices. */
export type DiveRound =
  | (RoundBase & { answerKind: 'place'; area: Area; conditions: Conditions })
  | (RoundBase & { answerKind: 'country'; choices: string[] });

/** A pack with a day, such as New York City, is seven new questions each day. */
export type Dive =
  | { kind: 'daily'; number: number; date: string; rounds: DiveRound[] }
  | {
      kind: 'pack';
      slug: string;
      title: string;
      blurb: string;
      day: { number: number; date: string } | null;
      rounds: DiveRound[];
    };

/** A round anywhere but New York City, which the walk shows on the globe. */
export const isWorldRound = (round: DiveRound) =>
  round.answerKind === 'country' || round.area.kind !== 'nyc';

export interface PackSummary {
  slug: string;
  title: string;
  blurb: string;
  size: number;
  daily: boolean;
}

const MISS_REASONS = ['area', 'type', 'borough', 'reviews', 'rating', 'country'] as const;
export type MissReason = (typeof MISS_REASONS)[number];

/** Where an answer is: the place itself, or a country's centroid. */
export interface Located {
  location: { lat: number; lng: number } | null;
}

/** A country answer's placeId is its ISO code, which is no place to meet. */
export type DiveAnswer = Located &
  (
    | { status: 'valid'; placeId: string; name: string; picks: number; blocks: number }
    | {
        status: 'miss';
        reason: MissReason;
        need: string;
        placeId: string;
        name: string;
        reviewCount: number;
        rating: number | null;
        borough: string | null;
      }
  );

export interface RoundResult {
  roundId: string;
  validTotal: number;
  answer: DiveAnswer;
  funFact: string | null;
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null;
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => typeof value === 'number';
const optionalNumber = (value: unknown) => (isNumber(value) ? value : undefined);
const oneOf = <T extends string>(options: readonly T[], value: unknown): T | undefined =>
  options.find((option) => option === value);

function parseConditions(value: unknown): Conditions | null {
  if (!isObject(value)) return null;
  const conditions: Conditions = {
    minReviews: optionalNumber(value.minReviews),
    maxReviews: optionalNumber(value.maxReviews),
    minRating: optionalNumber(value.minRating),
    borough: oneOf(BOROUGHS, value.borough),
  };
  return Object.fromEntries(
    Object.entries(conditions).filter(([, condition]) => condition !== undefined)
  ) as Conditions;
}

const NYC: Area = { kind: 'nyc' };
const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);

const WORLD: Area = { kind: 'world' };

/**
 * The area only scopes the place search, and the API judges every answer, so an area this
 * client cannot read searches the whole world. An API from before areas sends none, and every
 * round then was in New York.
 */
function parseArea(value: unknown): Area {
  if (value === undefined) return NYC;
  if (!isObject(value)) return WORLD;
  switch (value.kind) {
    case 'nyc':
      return NYC;
    case 'city':
      return isString(value.name) && isString(value.countryCode)
        ? { kind: 'city', name: value.name, countryCode: value.countryCode }
        : WORLD;
    case 'country':
    case 'excludeCountries':
      return isStrings(value.codes) ? { kind: value.kind, codes: value.codes } : WORLD;
    case 'continent':
      return isStrings(value.continents)
        ? { kind: 'continent', continents: value.continents }
        : WORLD;
    default:
      return WORLD;
  }
}

function parseRound(value: unknown): DiveRound | null {
  if (!isObject(value)) return null;
  const { id, prompt, placeNoun } = value;
  if (!isString(id) || !isString(prompt) || !isString(placeNoun)) return null;
  if (value.answerKind === 'country') {
    return isStrings(value.choices) && value.choices.length > 0
      ? { answerKind: 'country', id, prompt, placeNoun, choices: value.choices }
      : null;
  }
  const conditions = parseConditions(value.conditions);
  if (!conditions) return null;
  return { answerKind: 'place', id, prompt, placeNoun, area: parseArea(value.area), conditions };
}

function parseRounds(value: unknown): DiveRound[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const rounds = value.map(parseRound);
  return rounds.every((round) => round !== null) ? (rounds as DiveRound[]) : null;
}

export function parseDailyDive(body: unknown): Dive | null {
  if (!isObject(body) || !isNumber(body.number) || !isString(body.date)) return null;
  const rounds = parseRounds(body.rounds);
  return rounds && { kind: 'daily', number: body.number, date: body.date, rounds };
}

export function parsePack(body: unknown): Dive | null {
  if (!isObject(body)) return null;
  const { slug, title, blurb, number, date } = body;
  const rounds = parseRounds(body.rounds);
  if (!isString(slug) || !isString(title) || !isString(blurb) || !rounds) return null;
  const day = isNumber(number) && isString(date) ? { number, date } : null;
  return { kind: 'pack', slug, title, blurb, day, rounds };
}

export function parsePacks(body: unknown): PackSummary[] {
  if (!isObject(body) || !Array.isArray(body.packs)) return [];
  return body.packs.flatMap((pack): PackSummary[] =>
    isObject(pack) &&
    isString(pack.slug) &&
    isString(pack.title) &&
    isString(pack.blurb) &&
    isNumber(pack.size)
      ? [
          {
            slug: pack.slug,
            title: pack.title,
            blurb: pack.blurb,
            size: pack.size,
            daily: pack.daily === true,
          },
        ]
      : []
  );
}

function parseLocation(value: unknown): Located['location'] {
  if (!isObject(value) || !isNumber(value.lat) || !isNumber(value.lng)) return null;
  return { lat: value.lat, lng: value.lng };
}

function parseAnswer(value: unknown): DiveAnswer | null {
  if (!isObject(value) || !isString(value.placeId) || !isString(value.name)) return null;
  const { placeId, name } = value;
  const location = parseLocation(value.location);
  if (value.status === 'valid' && isNumber(value.picks) && isNumber(value.depth)) {
    return { status: 'valid', placeId, name, picks: value.picks, blocks: value.depth, location };
  }
  const reason = oneOf(MISS_REASONS, value.reason);
  if (value.status === 'miss' && reason && isNumber(value.reviewCount)) {
    return {
      status: 'miss',
      reason,
      need: isString(value.need) ? value.need : '',
      placeId,
      name,
      reviewCount: value.reviewCount,
      rating: isNumber(value.rating) ? value.rating : null,
      borough: isString(value.borough) ? value.borough : null,
      location,
    };
  }
  return null;
}

export function parseRoundResult(value: unknown): RoundResult | null {
  if (!isObject(value) || !isString(value.roundId) || !isNumber(value.validTotal)) return null;
  const answer = parseAnswer(value.answer);
  const funFact = isString(value.funFact) ? value.funFact : null;
  return answer && { roundId: value.roundId, validTotal: value.validTotal, answer, funFact };
}

export function parseProgress(body: unknown): RoundResult[] {
  if (!isObject(body) || !Array.isArray(body.rounds)) {
    throw new Error('Your walk did not load. Try again.');
  }
  return body.rounds.flatMap((round) => parseRoundResult(round) ?? []);
}

const count = (value: number) => value.toLocaleString('en-US');

export function missLine(
  answer: Extract<DiveAnswer, { status: 'miss' }>,
  round: DiveRound
): string {
  const conditions: Conditions = round.answerKind === 'place' ? round.conditions : {};
  const { minReviews, maxReviews, minRating, borough } = conditions;
  const reviews = `${answer.name} has ${count(answer.reviewCount)} Google reviews.`;
  switch (answer.reason) {
    case 'area':
    case 'country':
      return answer.need
        ? `${answer.name} isn't ${answer.need}.`
        : `${answer.name} doesn't count here.`;
    case 'type':
      return `Google doesn't list ${answer.name} as a ${round.placeNoun}.`;
    case 'borough':
      return answer.borough
        ? `${answer.name} is in ${answer.borough}, not ${borough ?? 'the right borough'}.`
        : `${answer.name} isn't in ${borough ?? 'the right borough'}.`;
    case 'reviews':
      return minReviews !== undefined && answer.reviewCount < minReviews
        ? `${reviews} This needs at least ${count(minReviews)}.`
        : `${reviews} This needs ${count(maxReviews ?? 0)} or fewer.`;
    case 'rating':
      return answer.rating === null
        ? `${answer.name} has no Google rating yet. This needs ${minRating ?? ''}+.`
        : `${answer.name} is rated ${answer.rating.toFixed(1)}. This needs ${minRating?.toFixed(1) ?? ''} or higher.`;
  }
}

export function blocksOf(answer: DiveAnswer): number {
  return answer.status === 'valid' ? answer.blocks : 0;
}

export function totalBlocks(results: readonly RoundResult[]): number {
  return results.reduce((sum, result) => sum + blocksOf(result.answer), 0);
}

export const TIERS = [
  { name: 'Main drag', color: '#e9a69e', tile: '🟨' },
  { name: 'Side street', color: '#dd8279', tile: '🟧' },
  { name: 'Back alley', color: '#c9534b', tile: '🟥' },
  { name: 'Off the map', color: '#a8323b', tile: '🐾' },
] as const;
export type Tier = (typeof TIERS)[number];

export function tierOf(blocks: number): Tier {
  const band = Math.floor((blocks / ROUND_MAX_BLOCKS) * TIERS.length);
  return TIERS[Math.max(0, Math.min(TIERS.length - 1, band))] ?? TIERS[0];
}

const MISS_TILE = '⬜';

export function shareTile(answer: DiveAnswer): string {
  return answer.status === 'miss' ? MISS_TILE : tierOf(answer.blocks).tile;
}

export function divePath(dive: Dive): string {
  return dive.kind === 'daily' ? DIVE_PATH : packPath(dive.slug);
}

export function diveName(dive: Dive): string {
  if (dive.kind === 'daily') return `${GAME_NAME} #${dive.number}`;
  return dive.day
    ? `${GAME_NAME}: ${dive.title} #${dive.day.number}`
    : `${GAME_NAME}: ${dive.title}`;
}

/** A daily walk closes at midnight. */
export const isDaily = (dive: Dive) => dive.kind === 'daily' || dive.day !== null;

export function shareText(dive: Dive, results: readonly RoundResult[]): string {
  const tiles = results.map((result) => shareTile(result.answer)).join('');
  return `${diveName(dive)} · ${totalBlocks(results)} blocks\n${tiles}\n${SHARE_HOST}${divePath(dive)}`;
}

export function meetupHref(answer: DiveAnswer, round: DiveRound): string | null {
  if (round.answerKind === 'country') return null;
  return planHref({ title: `Meet at ${answer.name}`, placeId: answer.placeId, src: 'nyc-dive' });
}

export function dayLabel(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

const PLAYER_KEY = 'w2m-dive-player';

export function playerId(): string {
  let id = localStorage.getItem(PLAYER_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(PLAYER_KEY, id);
  }
  return id;
}
