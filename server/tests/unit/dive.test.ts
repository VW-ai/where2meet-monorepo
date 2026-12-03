import { describe, it, expect } from "vitest";
import { boroughOf } from "../../src/lib/geo/nyc.js";
import type { PlaceFacts } from "../../src/lib/places/index.js";
import { diveDepth, judge } from "../../src/services/dive/game.js";
import type { Question } from "../../src/services/dive/questions.js";
import { dailyQuestions } from "../../src/services/dive/rounds.js";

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
  const steakhouses: Question = {
    slug: "steakhouses",
    prompt: "",
    placeNoun: "steakhouse",
    googlePlaceType: "steak_house",
    conditions: { minReviews: 1000 },
  };
  const keens: PlaceFacts = {
    placeId: "keens",
    name: "Keens Steakhouse",
    types: ["steak_house", "restaurant"],
    reviewCount: 6050,
    rating: 4.6,
    location: { lat: 40.75082, lng: -73.98777 },
    address: "72 W 36th St, New York, NY 10018, USA",
    borough: "Manhattan",
  };
  const judgeAs = (conditions: Question["conditions"], place: Partial<PlaceFacts> = {}) =>
    judge({ ...steakhouses, conditions }, { ...keens, ...place });

  it("accepts an NYC place of the type that meets every condition", () => {
    expect(
      judgeAs({ minReviews: 1000, maxReviews: 7000, minRating: 4.5, borough: "Manhattan" })
    ).toEqual({ kind: "valid" });
  });

  it("names the condition a place misses", () => {
    const miss = (reason: string) => ({ kind: "miss", reason });
    expect(judgeAs({}, { types: ["pizza_restaurant", "restaurant"] })).toEqual(miss("type"));
    expect(judgeAs({ minReviews: 1000 }, { reviewCount: 999 })).toEqual(miss("reviews"));
    expect(judgeAs({ maxReviews: 300 }, { reviewCount: 301 })).toEqual(miss("reviews"));
    expect(judgeAs({ minRating: 4.7 })).toEqual(miss("rating"));
    expect(judgeAs({ minRating: 4 }, { rating: null })).toEqual(miss("rating"));
    expect(judgeAs({ borough: "Brooklyn" })).toEqual(miss("borough"));
    expect(
      judgeAs(
        {},
        {
          location: { lat: 40.7439, lng: -74.0291 },
          address: "300 Washington St, Hoboken, NJ 07030, USA",
        }
      )
    ).toEqual(miss("area"));
  });
});

describe("boroughOf", () => {
  it("reads the borough from the ZIP code, not the city Google writes", () => {
    expect(boroughOf("72 W 36th St, New York, NY 10018, USA")).toBe("Manhattan");
    expect(boroughOf("178 Broadway, Brooklyn, NY 11211, USA")).toBe("Brooklyn");
    expect(boroughOf("60-12 Myrtle Ave, Ridgewood, NY 11385, USA")).toBe("Queens");
    expect(boroughOf("10-34 47th Rd, Long Island City, NY 11101, USA")).toBe("Queens");
    expect(boroughOf("2357 Arthur Ave, Bronx, NY 10458, USA")).toBe("Bronx");
    expect(boroughOf("524 Port Richmond Ave, Staten Island, NY 10302, USA")).toBe("Staten Island");
    expect(boroughOf("1 Main St, Floral Park, NY 11001, USA")).toBeNull();
    expect(boroughOf("300 Washington St, Hoboken, NJ 07030, USA")).toBeNull();
  });
});

describe("dailyQuestions", () => {
  it("gives seven different questions a day and none from the day before", () => {
    for (let day = 0; day < 400; day += 1) {
      const today = dailyQuestions(day).map((question) => question.slug);
      const yesterday = new Set(day > 0 ? dailyQuestions(day - 1).map((q) => q.slug) : []);
      expect(new Set(today).size).toBe(7);
      expect(today.filter((slug) => yesterday.has(slug))).toEqual([]);
    }
  });
});
