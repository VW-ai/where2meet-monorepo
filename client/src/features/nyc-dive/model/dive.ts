import { planHref } from '@/features/landing/model/plan-seed';

export const DIVE_PATH = '/nyc/dive';
const SHARE_LINK = 'where2meet.org/nyc/dive';

export interface DiveQuestion {
  id: string;
  date: string;
  prompt: string;
  placeNoun: string;
  topic: string;
  minReviews: number;
}

export type MissReason = 'area' | 'type' | 'reviews';

export type DiveAnswer =
  | { status: 'valid'; placeId: string; name: string; picks: number; depth: number }
  | { status: 'miss'; reason: MissReason; placeId: string; name: string; reviewCount: number };

export interface TopPick {
  placeId: string;
  name: string;
  picks: number;
}

export interface DiveResult {
  question: DiveQuestion;
  validTotal: number;
  answer: DiveAnswer | null;
  top: TopPick[];
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null;
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => typeof value === 'number';

export function parseQuestion(body: unknown): DiveQuestion | null {
  if (!isObject(body)) return null;
  const { id, date, prompt, placeNoun, topic, minReviews } = body;
  if (![id, date, prompt, placeNoun, topic].every(isString) || !isNumber(minReviews)) return null;
  return { id, date, prompt, placeNoun, topic, minReviews } as DiveQuestion;
}

function parseAnswer(value: unknown): DiveAnswer | null {
  if (!isObject(value) || !isString(value.placeId) || !isString(value.name)) return null;
  const { placeId, name } = value;
  if (value.status === 'valid' && isNumber(value.picks) && isNumber(value.depth)) {
    return { status: 'valid', placeId, name, picks: value.picks, depth: value.depth };
  }
  if (
    value.status === 'miss' &&
    (value.reason === 'area' || value.reason === 'type' || value.reason === 'reviews') &&
    isNumber(value.reviewCount)
  ) {
    return { status: 'miss', reason: value.reason, placeId, name, reviewCount: value.reviewCount };
  }
  return null;
}

export function parseResult(body: unknown): DiveResult {
  const question = isObject(body) ? parseQuestion(body.question) : null;
  if (!isObject(body) || !question || !isNumber(body.validTotal) || !Array.isArray(body.top)) {
    throw new Error('The dive results did not load. Try again.');
  }
  const top = body.top.flatMap((pick): TopPick[] =>
    isObject(pick) && isString(pick.placeId) && isString(pick.name) && isNumber(pick.picks)
      ? [{ placeId: pick.placeId, name: pick.name, picks: pick.picks }]
      : []
  );
  return { question, validTotal: body.validTotal, answer: parseAnswer(body.answer), top };
}

export function missLine(
  answer: Extract<DiveAnswer, { status: 'miss' }>,
  question: DiveQuestion
): string {
  switch (answer.reason) {
    case 'area':
      return `${answer.name} isn't in the five boroughs.`;
    case 'type':
      return `Google doesn't list ${answer.name} as a ${question.placeNoun}.`;
    case 'reviews':
      return `${answer.name} has ${answer.reviewCount.toLocaleString('en-US')} Google reviews. Today needs ${question.minReviews.toLocaleString('en-US')}.`;
  }
}

export function shareText(answer: DiveAnswer, question: DiveQuestion): string {
  return answer.status === 'valid'
    ? `I dove ${answer.depth} m on ${question.topic} 🤿 ${SHARE_LINK}`
    : `I surfaced on ${question.topic} today. Can you dive deeper? ${SHARE_LINK}`;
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
