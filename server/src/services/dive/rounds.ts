import { PACKS, type Pack } from "./packs.js";
import { QUESTIONS, type Question } from "./questions.js";
import { WALKS, type DailyWalk } from "./walks.js";

export const QUESTIONS_PER_DIVE = 7;
const TIME_ZONE = "America/New_York";
const DAY_MS = 86_400_000;

export type RoundContext =
  | { kind: "daily"; walk: string; date: string }
  | { kind: "pack"; pack: string };

export interface Round {
  id: string;
  context: RoundContext;
  question: Question;
}

export interface DailyDive {
  number: number;
  date: string;
  rounds: Round[];
}

export function newYorkDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

function daysSince(launch: string, date: string): number {
  return Math.max(0, Math.round((Date.parse(date) - Date.parse(launch)) / DAY_MS));
}

export function dailyQuestions(bank: readonly Question[], day: number): Question[] {
  const start = (day * QUESTIONS_PER_DIVE) % bank.length;
  return [...bank, ...bank].slice(start, start + QUESTIONS_PER_DIVE);
}

export function dailyDive(walk: DailyWalk, date: string): DailyDive {
  const day = daysSince(walk.launch, date);
  const rounds = dailyQuestions(walk.bank, day).map((question) => ({
    id: `${walk.idPrefix}${date}-${question.slug}`,
    context: { kind: "daily", walk: walk.slug, date } as const,
    question,
  }));
  return { number: day + 1, date, rounds };
}

type SetPack = Extract<Pack, { kind: "set" }>;

export function packRounds(pack: SetPack): Round[] {
  return pack.questions.map((slug) => ({
    id: `pack-${pack.slug}-${slug}`,
    context: { kind: "pack", pack: pack.slug },
    question: QUESTIONS[slug],
  }));
}

const PACK_ROUNDS = new Map(
  PACKS.flatMap((pack) => (pack.kind === "set" ? packRounds(pack) : [])).map((round) => [
    round.id,
    round,
  ])
);

export function roundById(id: string): Round | null {
  const packRound = PACK_ROUNDS.get(id);
  if (packRound) return packRound;
  const walk = WALKS.find((candidate) => id.startsWith(candidate.idPrefix));
  if (!walk) return null;
  const date = id.slice(walk.idPrefix.length, walk.idPrefix.length + 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return null;
  return dailyDive(walk, date).rounds.find((round) => round.id === id) ?? null;
}

export function isOpen(round: Round, today: string): boolean {
  return round.context.kind === "pack" || round.context.date === today;
}
