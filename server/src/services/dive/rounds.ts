import { PACKS, type Pack } from "./packs.js";
import { BANK, QUESTIONS, type Question } from "./questions.js";

export const QUESTIONS_PER_DIVE = 7;
const LAUNCH_DATE = "2026-12-04";
const TIME_ZONE = "America/New_York";
const DAY_MS = 86_400_000;

export type RoundContext = { kind: "daily"; date: string } | { kind: "pack"; pack: string };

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

function daysSinceLaunch(date: string): number {
  return Math.max(0, Math.round((Date.parse(date) - Date.parse(LAUNCH_DATE)) / DAY_MS));
}

/** Day d takes the bank's next seven questions, so consecutive days never share one. */
export function dailyQuestions(day: number): Question[] {
  return Array.from(
    { length: QUESTIONS_PER_DIVE },
    (_, offset) => BANK[(day * QUESTIONS_PER_DIVE + offset) % BANK.length] as Question
  );
}

export function dailyDive(date: string): DailyDive {
  const day = daysSinceLaunch(date);
  const rounds = dailyQuestions(day).map((question) => ({
    id: `${date}-${question.slug}`,
    context: { kind: "daily", date } as const,
    question,
  }));
  return { number: day + 1, date, rounds };
}

export function packRounds(pack: Pack): Round[] {
  return pack.questions.map((slug) => ({
    id: `pack-${pack.slug}-${slug}`,
    context: { kind: "pack", pack: pack.slug },
    question: QUESTIONS[slug],
  }));
}

const PACK_ROUNDS = new Map(PACKS.flatMap(packRounds).map((round) => [round.id, round]));

export function roundById(id: string): Round | null {
  const packRound = PACK_ROUNDS.get(id);
  if (packRound) return packRound;
  const date = id.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return null;
  return dailyDive(date).rounds.find((round) => round.id === id) ?? null;
}

/** Packs stay open; a daily round takes answers only on its own New York day. */
export function isOpen(round: Round, today: string): boolean {
  return round.context.kind === "pack" || round.context.date === today;
}
