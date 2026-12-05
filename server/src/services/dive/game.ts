import { countryName } from "../../lib/geo/countries.js";
import type { PlaceFacts } from "../../lib/places/index.js";
import { describeArea, inArea } from "./area.js";
import type { CountryQuestion, PlaceQuestion, Question } from "./questions.js";

interface Rule {
  reason: string;
  passes: (question: PlaceQuestion, place: PlaceFacts) => boolean;
  /** The condition the rule checks, as a phrase a miss can show, such as "in Europe". */
  need: (question: PlaceQuestion) => string;
}

const count = (value: number) => value.toLocaleString("en-US");

function reviewsNeed({ minReviews, maxReviews }: PlaceQuestion["conditions"]): string {
  if (minReviews !== undefined && maxReviews !== undefined) {
    return `between ${count(minReviews)} and ${count(maxReviews)} Google reviews`;
  }
  if (maxReviews !== undefined) return `${count(maxReviews)} or fewer Google reviews`;
  return `at least ${count(minReviews ?? 0)} Google reviews`;
}

const RULES = [
  {
    reason: "area",
    passes: (question, place) => inArea(question.area, place),
    need: (question) => describeArea(question.area),
  },
  {
    reason: "type",
    passes: (question, place) => place.types.includes(question.googlePlaceType),
    need: (question) => `listed on Google as a ${question.placeNoun}`,
  },
  {
    reason: "borough",
    passes: ({ conditions: { borough } }, place) => !borough || place.borough === borough,
    need: ({ conditions: { borough } }) => `in ${borough ?? "the right borough"}`,
  },
  {
    reason: "reviews",
    passes: ({ conditions: { minReviews = 0, maxReviews = Infinity } }, place) =>
      place.reviewCount >= minReviews && place.reviewCount <= maxReviews,
    need: (question) => reviewsNeed(question.conditions),
  },
  {
    reason: "rating",
    passes: ({ conditions: { minRating } }, place) =>
      minRating === undefined || (place.rating ?? 0) >= minRating,
    need: ({ conditions: { minRating } }) => `rated ${(minRating ?? 0).toFixed(1)} or higher`,
  },
] as const satisfies readonly Rule[];

const COUNTRY_MISS = "country";

export type MissReason = (typeof RULES)[number]["reason"] | typeof COUNTRY_MISS;
export const MISS_REASONS: readonly MissReason[] = [
  ...RULES.map((rule) => rule.reason),
  COUNTRY_MISS,
];

export type Verdict = { kind: "valid" } | { kind: "miss"; reason: MissReason; need: string };

/** The condition a miss broke, as a phrase that names it. */
export function needFor(question: Question, reason: MissReason): string {
  if (question.answerKind === "country") {
    return `one of ${new Intl.ListFormat("en", { type: "disjunction" }).format(
      question.countries.map(countryName)
    )}`;
  }
  const rule = RULES.find((candidate) => candidate.reason === reason);
  return rule ? rule.need(question) : "";
}

export function judge(question: PlaceQuestion, place: PlaceFacts): Verdict {
  const broken = RULES.find((rule) => !rule.passes(question, place));
  return broken
    ? { kind: "miss", reason: broken.reason, need: broken.need(question) }
    : { kind: "valid" };
}

export function judgeCountry(question: CountryQuestion, countryCode: string): Verdict {
  return question.countries.includes(countryCode)
    ? { kind: "valid" }
    : { kind: "miss", reason: COUNTRY_MISS, need: needFor(question, COUNTRY_MISS) };
}

const FULLY_POPULAR_REVIEW_MULTIPLE = 20;
/**
 * How fast the crowd's share takes over from the review-count guess, in answers after the
 * first. At 2.5 the crowd weighs 0.80 by 5 answers, 0.94 by 8 and 0.97 by 10.
 */
const CROWD_TAKEOVER_ANSWERS = 2.5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function reviewPrior(reviewCount: number, minReviews: number): number {
  const popularity = clamp(
    Math.log10(reviewCount / minReviews) / Math.log10(FULLY_POPULAR_REVIEW_MULTIPLE),
    0,
    1
  );
  return 1 - popularity;
}

/** A lone first answer says nothing about the crowd, so it weighs nothing until a second arrives. */
function crowdWeight(validTotal: number): number {
  return 1 - Math.exp(-Math.max(0, validTotal - 1) / CROWD_TAKEOVER_ANSWERS);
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
  return blendDepth(picks, validTotal, reviewPrior(reviewCount, minReviews));
}

function blendDepth(picks: number, validTotal: number, prior: number): number {
  const crowd = 1 - picks / validTotal;
  const weight = crowdWeight(validTotal);
  return Math.round(100 * (weight * crowd + (1 - weight) * prior));
}

/** A country has no review count to hint at how many players will name it. */
const NO_EVIDENCE_PRIOR = 0.5;

const DEFAULT_REVIEW_FLOOR = 200;

export function roundDepth(
  question: Question,
  { picks, validTotal, reviewCount }: { picks: number; validTotal: number; reviewCount: number }
): number {
  if (question.answerKind === "country") return blendDepth(picks, validTotal, NO_EVIDENCE_PRIOR);
  const minReviews = question.conditions.minReviews ?? DEFAULT_REVIEW_FLOOR;
  return diveDepth({ picks, validTotal, reviewCount, minReviews });
}
