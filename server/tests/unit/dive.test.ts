import { describe, it, expect } from "vitest";
import type { PlaceFacts } from "../../src/lib/places/index.js";
import { diveDepth, judge } from "../../src/services/dive/game.js";

describe("diveDepth", () => {
  const minReviews = 1000;

  it("leans on the review count while one player has answered", () => {
    expect(diveDepth({ picks: 1, validTotal: 1, reviewCount: 1000, minReviews })).toBe(97);
    expect(diveDepth({ picks: 1, validTotal: 1, reviewCount: 20_000, minReviews })).toBe(0);
  });

  it("dives shallower the more players named the same place", () => {
    const crowded = diveDepth({ picks: 150, validTotal: 300, reviewCount: 1000, minReviews });
    const rare = diveDepth({ picks: 3, validTotal: 300, reviewCount: 1000, minReviews });
    expect(crowded).toBe(55);
    expect(rare).toBe(99);
  });

  it("dives deep for the only pick of a famous place once the crowd is large", () => {
    expect(diveDepth({ picks: 1, validTotal: 300, reviewCount: 20_000, minReviews })).toBe(91);
  });
});

describe("judge", () => {
  const question = { googlePlaceType: "steak_house", minReviews: 1000 };
  const keens: PlaceFacts = {
    placeId: "keens",
    name: "Keens Steakhouse",
    types: ["steak_house", "restaurant"],
    reviewCount: 6050,
    location: { lat: 40.75082, lng: -73.98777 },
    address: "72 W 36th St, New York, NY 10018, USA",
  };

  it("accepts an NYC place of the type with enough reviews", () => {
    expect(judge(question, keens)).toEqual({ kind: "valid" });
  });

  it("names the condition a place misses", () => {
    const miss = (place: Partial<PlaceFacts>) => judge(question, { ...keens, ...place });
    expect(miss({ types: ["pizza_restaurant", "restaurant"] })).toEqual({
      kind: "miss",
      reason: "type",
    });
    expect(miss({ reviewCount: 999 })).toEqual({ kind: "miss", reason: "reviews" });
    expect(
      miss({
        location: { lat: 40.7439, lng: -74.0291 },
        address: "300 Washington St, Hoboken, NJ 07030, USA",
      })
    ).toEqual({ kind: "miss", reason: "area" });
  });
});
