import { NYC_BANK, type Question } from "./questions.js";
import { WORLD_BANK } from "./world.js";

/** Seven questions a day, drawn in turn from one bank, from its launch day on. */
export interface DailyWalk {
  slug: string;
  bank: readonly Question[];
  launch: string;
  /**
   * Starts every round id, before `<date>-<question slug>`. The New York walk has none: it was
   * the only daily walk until the world walk, and answers stored under its ids must keep
   * resolving to the same questions.
   */
  idPrefix: string;
}

export const WORLD_WALK: DailyWalk = {
  slug: "world",
  bank: WORLD_BANK,
  launch: "2026-12-05",
  idPrefix: "world-",
};

export const NYC_WALK: DailyWalk = {
  slug: "new-york-city",
  bank: NYC_BANK,
  launch: "2026-12-04",
  idPrefix: "",
};

/** The walk an unprefixed id belongs to comes last, so a prefixed walk claims its ids first. */
export const WALKS: readonly DailyWalk[] = [WORLD_WALK, NYC_WALK];
