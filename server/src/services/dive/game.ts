import { inNyc } from "../../lib/geo/nyc.js";
import type { PlaceFacts } from "../../lib/places/index.js";
import type { Question } from "./questions.js";

interface Rule {
  reason: string;
  passes: (question: Question, place: PlaceFacts) => boolean;
}

/** Checked in order; a place that misses is told the first rule it breaks. */
const RULES = [
  { reason: "area", passes: (_, place) => inNyc(place.location, place.address) },
  { reason: "type", passes: (question, place) => place.types.includes(question.googlePlaceType) },
  {
    reason: "borough",
    passes: ({ conditions: { borough } }, place) => !borough || place.borough === borough,
  },
  {
    reason: "reviews",
    passes: ({ conditions: { minReviews = 0, maxReviews = Infinity } }, place) =>
      place.reviewCount >= minReviews && place.reviewCount <= maxReviews,
  },
  {
    reason: "rating",
    passes: ({ conditions: { minRating } }, place) =>
      minRating === undefined || (place.rating ?? 0) >= minRating,
  },
] as const satisfies readonly Rule[];

export type MissReason = (typeof RULES)[number]["reason"];
export const MISS_REASONS: readonly MissReason[] = RULES.map((rule) => rule.reason);

export type Verdict = { kind: "valid" } | { kind: "miss"; reason: MissReason };

export function judge(question: Question, place: PlaceFacts): Verdict {
  const broken = RULES.find((rule) => !rule.passes(question, place));
  return broken ? { kind: "miss", reason: broken.reason } : { kind: "valid" };
}

const FULLY_POPULAR_REVIEW_MULTIPLE = 20;
const CROWD_HALF_WEIGHT = 30;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function reviewPrior(reviewCount: number, minReviews: number): number {
  const popularity = clamp(
    Math.log10(reviewCount / minReviews) / Math.log10(FULLY_POPULAR_REVIEW_MULTIPLE),
    0,
    1
  );
  return 1 - popularity;
}

function crowdWeight(validTotal: number): number {
  return validTotal / (validTotal + CROWD_HALF_WEIGHT);
}

export function diveDepth({
  picks,
  validTotal,
  reviewCount,
  minReviews,
}: {
  picks: number;
  validTotal: number;
  reviewCount: number;
  minReviews: number;
}): number {
  const crowd = 1 - picks / validTotal;
  const weight = crowdWeight(validTotal);
  return Math.round(100 * (weight * crowd + (1 - weight) * reviewPrior(reviewCount, minReviews)));
}

/**
 * Questions with no review floor still need one for the review prior. At 50, every place
 * past 1,000 reviews scored 0 m for the first players; 200 keeps a 2,000-review pick near 23 m.
 */
const DEFAULT_REVIEW_FLOOR = 200;

export function roundDepth(
  question: Question,
  { picks, validTotal, reviewCount }: { picks: number; validTotal: number; reviewCount: number }
): number {
  const minReviews = question.conditions.minReviews ?? DEFAULT_REVIEW_FLOOR;
  return diveDepth({ picks, validTotal, reviewCount, minReviews });
}
