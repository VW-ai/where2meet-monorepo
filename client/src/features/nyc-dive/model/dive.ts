import { planHref } from '@/features/landing/model/plan-seed';

export const DIVE_PATH = '/nyc/dive';
export const PACKS_PATH = `${DIVE_PATH}/packs`;
export const ROUND_MAX_DEPTH = 100;
const SHARE_HOST = 'where2meet.org';

export const packPath = (slug: string) => `${PACKS_PATH}/${slug}`;

const BOROUGHS = ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'] as const;
export type Borough = (typeof BOROUGHS)[number];

export interface Conditions {
  minReviews?: number;
  maxReviews?: number;
  minRating?: number;
  borough?: Borough;
}

export interface DiveRound {
  id: string;
  prompt: string;
  placeNoun: string;
  conditions: Conditions;
}

export type Dive =
  | { kind: 'daily'; number: number; date: string; rounds: DiveRound[] }
  | { kind: 'pack'; slug: string; title: string; blurb: string; rounds: DiveRound[] };

export interface PackSummary {
  slug: string;
  title: string;
  blurb: string;
  size: number;
}

const MISS_REASONS = ['area', 'type', 'borough', 'reviews', 'rating'] as const;
export type MissReason = (typeof MISS_REASONS)[number];

export type DiveAnswer =
  | { status: 'valid'; placeId: string; name: string; picks: number; depth: number }
  | {
      status: 'miss';
      reason: MissReason;
      placeId: string;
      name: string;
      reviewCount: number;
      rating: number | null;
      borough: string | null;
    };

export interface RoundResult {
  roundId: string;
  validTotal: number;
  answer: DiveAnswer;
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

function parseRound(value: unknown): DiveRound | null {
  if (!isObject(value)) return null;
  const { id, prompt, placeNoun } = value;
  const conditions = parseConditions(value.conditions);
  if (!isString(id) || !isString(prompt) || !isString(placeNoun) || !conditions) return null;
  return { id, prompt, placeNoun, conditions };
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
  const { slug, title, blurb } = body;
  const rounds = parseRounds(body.rounds);
  if (!isString(slug) || !isString(title) || !isString(blurb) || !rounds) return null;
  return { kind: 'pack', slug, title, blurb, rounds };
}

export function parsePacks(body: unknown): PackSummary[] {
  if (!isObject(body) || !Array.isArray(body.packs)) return [];
  return body.packs.flatMap((pack): PackSummary[] =>
    isObject(pack) &&
    isString(pack.slug) &&
    isString(pack.title) &&
    isString(pack.blurb) &&
    isNumber(pack.size)
      ? [{ slug: pack.slug, title: pack.title, blurb: pack.blurb, size: pack.size }]
      : []
  );
}

function parseAnswer(value: unknown): DiveAnswer | null {
  if (!isObject(value) || !isString(value.placeId) || !isString(value.name)) return null;
  const { placeId, name } = value;
  if (value.status === 'valid' && isNumber(value.picks) && isNumber(value.depth)) {
    return { status: 'valid', placeId, name, picks: value.picks, depth: value.depth };
  }
  const reason = oneOf(MISS_REASONS, value.reason);
  if (value.status === 'miss' && reason && isNumber(value.reviewCount)) {
    return {
      status: 'miss',
      reason,
      placeId,
      name,
      reviewCount: value.reviewCount,
      rating: isNumber(value.rating) ? value.rating : null,
      borough: isString(value.borough) ? value.borough : null,
    };
  }
  return null;
}

export function parseRoundResult(value: unknown): RoundResult | null {
  if (!isObject(value) || !isString(value.roundId) || !isNumber(value.validTotal)) return null;
  const answer = parseAnswer(value.answer);
  return answer && { roundId: value.roundId, validTotal: value.validTotal, answer };
}

export function parseProgress(body: unknown): RoundResult[] {
  if (!isObject(body) || !Array.isArray(body.rounds)) {
    throw new Error('Your dive did not load. Try again.');
  }
  return body.rounds.flatMap((round) => parseRoundResult(round) ?? []);
}

const count = (value: number) => value.toLocaleString('en-US');

export function missLine(
  answer: Extract<DiveAnswer, { status: 'miss' }>,
  round: DiveRound
): string {
  const { minReviews, maxReviews, minRating, borough } = round.conditions;
  const reviews = `${answer.name} has ${count(answer.reviewCount)} Google reviews.`;
  switch (answer.reason) {
    case 'area':
      return `${answer.name} isn't in the five boroughs.`;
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

export function depthOf(answer: DiveAnswer): number {
  return answer.status === 'valid' ? answer.depth : 0;
}

export function totalDepth(results: readonly RoundResult[]): number {
  return results.reduce((sum, result) => sum + depthOf(result.answer), 0);
}

const DEPTH_SQUARES = ['🟩', '🟦', '🟪', '⬛'];
const SQUARE_BAND = ROUND_MAX_DEPTH / DEPTH_SQUARES.length;

export function depthSquare(answer: DiveAnswer): string {
  if (answer.status === 'miss') return '⬜';
  const band = Math.min(DEPTH_SQUARES.length - 1, Math.floor(answer.depth / SQUARE_BAND));
  return DEPTH_SQUARES[band] ?? '⬛';
}

export function divePath(dive: Dive): string {
  return dive.kind === 'daily' ? DIVE_PATH : packPath(dive.slug);
}

export function diveName(dive: Dive): string {
  return dive.kind === 'daily' ? `NYC Deep Dive #${dive.number}` : `NYC Deep Dive: ${dive.title}`;
}

export function shareText(dive: Dive, results: readonly RoundResult[]): string {
  const grid = results.map((result) => depthSquare(result.answer)).join('');
  return `${diveName(dive)} 🤿 ${totalDepth(results)} m\n${grid}\n${SHARE_HOST}${divePath(dive)}`;
}

export function meetupHref(answer: DiveAnswer): string {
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
