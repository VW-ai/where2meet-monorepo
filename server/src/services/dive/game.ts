import { inNyc } from "../../lib/geo/nyc.js";
import type { PlaceFacts } from "../../lib/places/index.js";
import type { Question } from "./questions.js";

export type MissReason = "area" | "type" | "reviews";

export type Verdict = { kind: "valid" } | { kind: "miss"; reason: MissReason };

export function judge(
  question: Pick<Question, "googlePlaceType" | "minReviews">,
  place: PlaceFacts
): Verdict {
  if (!inNyc(place.location, place.address)) return { kind: "miss", reason: "area" };
  if (!place.types.includes(question.googlePlaceType)) return { kind: "miss", reason: "type" };
  if (place.reviewCount < question.minReviews) return { kind: "miss", reason: "reviews" };
  return { kind: "valid" };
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
