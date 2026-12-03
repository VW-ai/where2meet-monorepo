export interface Question {
  slug: string;
  date: string;
  prompt: string;
  placeNoun: string;
  topic: string;
  googlePlaceType: string;
  minReviews: number;
}

export interface Round {
  id: string;
  date: string;
  question: Question;
}

const TIME_ZONE = "America/New_York";
const DAY_MS = 86_400_000;

export const QUESTIONS: readonly [Question, ...Question[]] = [
  {
    slug: "steakhouses",
    date: "2026-12-04",
    prompt: "Name an NYC steakhouse with at least 1,000 Google reviews.",
    placeNoun: "steakhouse",
    topic: "NYC steakhouses",
    googlePlaceType: "steak_house",
    minReviews: 1000,
  },
  {
    slug: "ramen",
    date: "2026-12-05",
    prompt: "Name an NYC ramen spot with at least 500 Google reviews.",
    placeNoun: "ramen restaurant",
    topic: "NYC ramen",
    googlePlaceType: "ramen_restaurant",
    minReviews: 500,
  },
  {
    slug: "pizza",
    date: "2026-12-06",
    prompt: "Name an NYC pizza place with at least 1,000 Google reviews.",
    placeNoun: "pizza place",
    topic: "NYC pizza",
    googlePlaceType: "pizza_restaurant",
    minReviews: 1000,
  },
  {
    slug: "coffee",
    date: "2026-12-07",
    prompt: "Name an NYC coffee shop with at least 300 Google reviews.",
    placeNoun: "coffee shop",
    topic: "NYC coffee shops",
    googlePlaceType: "coffee_shop",
    minReviews: 300,
  },
  {
    slug: "bagels",
    date: "2026-12-08",
    prompt: "Name an NYC bagel shop with at least 300 Google reviews.",
    placeNoun: "bagel shop",
    topic: "NYC bagels",
    googlePlaceType: "bagel_shop",
    minReviews: 300,
  },
  {
    slug: "bakeries",
    date: "2026-12-09",
    prompt: "Name an NYC bakery with at least 500 Google reviews.",
    placeNoun: "bakery",
    topic: "NYC bakeries",
    googlePlaceType: "bakery",
    minReviews: 500,
  },
  {
    slug: "museums",
    date: "2026-12-10",
    prompt: "Name an NYC museum with at least 1,000 Google reviews.",
    placeNoun: "museum",
    topic: "NYC museums",
    googlePlaceType: "museum",
    minReviews: 1000,
  },
  {
    slug: "chinese",
    date: "2026-12-11",
    prompt: "Name an NYC Chinese restaurant with at least 500 Google reviews.",
    placeNoun: "Chinese restaurant",
    topic: "NYC Chinese food",
    googlePlaceType: "chinese_restaurant",
    minReviews: 500,
  },
];

export function newYorkDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export function roundOn(date: string): Round {
  const [first] = QUESTIONS;
  const rotation = Math.max(0, daysBetween(first.date, date)) % QUESTIONS.length;
  const question =
    QUESTIONS.find((candidate) => candidate.date === date) ?? QUESTIONS[rotation] ?? first;
  return { id: `${date}-${question.slug}`, date, question };
}

export function roundById(id: string): Round | null {
  const date = id.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return null;
  const round = roundOn(date);
  return round.id === id ? round : null;
}
