import { readdirSync, readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { continentOf, isCountryCode } from "../../src/lib/geo/countries.js";
import { boroughOf } from "../../src/lib/geo/nyc.js";
import { regionOf } from "../../src/lib/places/facts.js";
import type { PlaceFacts } from "../../src/lib/places/index.js";
import { inArea, type Area } from "../../src/services/dive/area.js";
import {
  diveDepth,
  judge,
  judgeCountry,
  MISS_REASONS,
  roundDepth,
} from "../../src/services/dive/game.js";
import {
  NYC_BANK,
  type CountryQuestion,
  type PlaceQuestion,
} from "../../src/services/dive/questions.js";
import { dailyQuestions, roundById } from "../../src/services/dive/rounds.js";
import { WORLD_BANK } from "../../src/services/dive/world.js";

describe("diveDepth", () => {
  const minReviews = 1000;
  const depth = (picks: number, validTotal: number, reviewCount: number) =>
    diveDepth({ picks, validTotal, reviewCount, minReviews });

  it("scores a lone first pick from the review count alone", () => {
    expect(depth(1, 1, 1000)).toBe(100);
    expect(depth(1, 1, 20_000)).toBe(0);
  });

  // Bug: with crowd weight n/(n+30), 7 of 8 players on one obscure place still dove 73 blocks.
  it("dives shallow once most of a handful of players named the same place", () => {
    expect(depth(5, 5, 1000)).toBeLessThanOrEqual(25);
    expect(depth(7, 8, 1000)).toBeLessThan(20);
    expect(depth(10, 11, 1000)).toBeLessThan(20);
  });

  // Bug: the same prior kept a unique pick of a famous place shallow until hundreds had played.
  it("dives deep for the only pick of a famous place among ten players", () => {
    expect(depth(1, 10, 20_000)).toBeGreaterThanOrEqual(85);
  });
});

describe("judge", () => {
  const steakhouses: PlaceQuestion = {
    slug: "steakhouses",
    prompt: "",
    answerKind: "place",
    area: { kind: "nyc" },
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
    country: { code: "US", name: "United States" },
    locality: "New York",
    adminArea: "New York",
    borough: "Manhattan",
  };
  const judgeAs = (conditions: PlaceQuestion["conditions"], place: Partial<PlaceFacts> = {}) =>
    judge({ ...steakhouses, conditions }, { ...keens, ...place });

  it("accepts an NYC place of the type that meets every condition", () => {
    expect(
      judgeAs({ minReviews: 1000, maxReviews: 7000, minRating: 4.5, borough: "Manhattan" })
    ).toEqual({ kind: "valid" });
  });

  it("names the condition a place misses", () => {
    const miss = (reason: string) => expect.objectContaining({ kind: "miss", reason });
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

  it("keeps every bank question to the five boroughs", () => {
    const yonkers = {
      ...keens,
      location: { lat: 40.9312, lng: -73.8988 },
      address: "1 Larkin Plaza, Yonkers, NY 10701, USA",
      locality: "Yonkers",
      borough: null,
    };
    for (const question of NYC_BANK) {
      expect(judge(question, { ...yonkers, types: [question.googlePlaceType] })).toMatchObject({
        kind: "miss",
        reason: "area",
      });
    }
  });

  it("says which area a place misses", () => {
    const fushimiInari = {
      ...keens,
      address: "68 Fukakusa Yabunouchicho, Fushimi Ward, Kyoto, 612-0882, Japan",
      location: { lat: 34.96714, lng: 135.77267 },
      country: { code: "JP", name: "Japan" },
      locality: "Kyoto",
    };
    const inEurope = { ...steakhouses, area: { kind: "continent", continents: ["EU"] } } as const;
    expect(judge(inEurope, fushimiInari)).toEqual({
      kind: "miss",
      reason: "area",
      need: "in Europe",
    });
    expect(judge({ ...steakhouses, conditions: {} }, { ...keens, rating: null })).toEqual({
      kind: "valid",
    });
  });
});

describe("inArea", () => {
  const kyoto: PlaceFacts = {
    placeId: "fushimi",
    name: "Fushimi Inari Taisha",
    types: ["shinto_shrine"],
    reviewCount: 81200,
    rating: 4.7,
    location: { lat: 34.96714, lng: 135.77267 },
    address: "68 Fukakusa Yabunouchicho, Fushimi Ward, Kyoto, 612-0882, Japan",
    country: { code: "JP", name: "Japan" },
    locality: "Kyoto",
    adminArea: "Kyoto",
    borough: null,
  };
  const cases: [Area, boolean][] = [
    [{ kind: "nyc" }, false],
    [{ kind: "city", name: "kyoto", countryCode: "JP" }, true],
    [{ kind: "city", name: "Kyoto", countryCode: "US" }, false],
    [{ kind: "city", name: "Osaka", countryCode: "JP" }, false],
    [{ kind: "country", codes: ["FR", "JP"] }, true],
    [{ kind: "country", codes: ["FR"] }, false],
    [{ kind: "continent", continents: ["AS"] }, true],
    [{ kind: "continent", continents: ["EU", "NA"] }, false],
    [{ kind: "excludeCountries", codes: ["JP"] }, false],
    [{ kind: "excludeCountries", codes: ["FR"] }, true],
    [{ kind: "world" }, true],
  ];

  it.each(cases)("judges a Kyoto shrine against %o as %s", (area, inside) => {
    expect(inArea(area, kyoto)).toBe(inside);
  });

  it("keeps a place with no country out of every country-based area", () => {
    const unknown = { ...kyoto, country: null };
    expect(inArea({ kind: "excludeCountries", codes: ["FR"] }, unknown)).toBe(false);
    expect(inArea({ kind: "continent", continents: ["AS"] }, unknown)).toBe(false);
    expect(inArea({ kind: "world" }, unknown)).toBe(true);
  });
});

describe("continentOf", () => {
  it("files each country under one continent, transcontinental ones included", () => {
    expect(continentOf("JP")).toBe("AS");
    expect(continentOf("br")).toBe("SA");
    expect(continentOf("MX")).toBe("NA");
    expect(continentOf("RU")).toBe("EU");
    expect(continentOf("TR")).toBe("AS");
    expect(continentOf("EG")).toBe("AF");
    expect(continentOf("NZ")).toBe("OC");
    expect(continentOf("AQ")).toBe("AN");
    expect(continentOf("ZZ")).toBeNull();
  });
});

describe("regionOf", () => {
  it("reads the country code, city and state from Places (New) address components", () => {
    expect(
      regionOf([
        { longText: "Kyoto", shortText: "Kyoto", types: ["locality", "political"] },
        { longText: "Kyoto", shortText: "Kyoto", types: ["administrative_area_level_1"] },
        { longText: "Japan", shortText: "JP", types: ["country", "political"] },
      ])
    ).toEqual({ country: { code: "JP", name: "Japan" }, locality: "Kyoto", adminArea: "Kyoto" });
    expect(
      regionOf([
        { longText: "London", shortText: "London", types: ["postal_town"] },
        { longText: "United Kingdom", shortText: "GB", types: ["country"] },
      ])
    ).toMatchObject({ country: { code: "GB" }, locality: "London", adminArea: null });
    expect(regionOf([])).toEqual({ country: null, locality: null, adminArea: null });
  });
});

describe("country answers", () => {
  const sakuraCountries: CountryQuestion = {
    slug: "sakura",
    prompt: "Name a country where cherry blossoms are a national symbol.",
    placeNoun: "country",
    answerKind: "country",
    countries: ["JP", "KR"],
  };

  it("accepts a country on the question's list and names the list on a miss", () => {
    expect(judgeCountry(sakuraCountries, "JP")).toEqual({ kind: "valid" });
    expect(judgeCountry(sakuraCountries, "CN")).toEqual({
      kind: "miss",
      reason: "country",
      need: "one of Japan or South Korea",
    });
  });

  it("scores a country on picks alone, with no review count to read as rare", () => {
    const depth = (picks: number, validTotal: number) =>
      roundDepth(sakuraCountries, { picks, validTotal, reviewCount: 0 });
    expect(depth(1, 1)).toBe(50);
    expect(depth(7, 8)).toBeLessThan(20);
    expect(depth(3, 300)).toBeGreaterThan(depth(150, 300));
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
  it.each([
    ["world", WORLD_BANK],
    ["New York", NYC_BANK],
  ])("gives seven different %s questions a day and none from the day before", (_, bank) => {
    for (let day = 0; day < 400; day += 1) {
      const today = dailyQuestions(bank, day).map((question) => question.slug);
      const yesterday = new Set(day > 0 ? dailyQuestions(bank, day - 1).map((q) => q.slug) : []);
      expect(new Set(today).size).toBe(7);
      expect(today.filter((slug) => yesterday.has(slug))).toEqual([]);
    }
  });
});

describe("roundById", () => {
  it("keeps New York round ids stored before the world walk on the same questions", () => {
    expect(roundById("2026-12-04-steakhouses")?.question.slug).toBe("steakhouses");
    expect(roundById("2026-12-05-big-bars")?.question.slug).toBe("big-bars");
    expect(roundById("world-2026-12-05-world-icons")?.question.slug).toBe("world-icons");
    expect(roundById("2026-12-05-world-icons")).toBeNull();
  });
});

describe("world bank", () => {
  it("names only country codes a player can answer with", () => {
    const codes = WORLD_BANK.flatMap((question) => {
      if (question.answerKind === "country") return question.countries;
      const { area } = question;
      if (area.kind === "city") return [area.countryCode];
      return "codes" in area ? area.codes : [];
    });
    expect(codes.filter((code) => !isCountryCode(code))).toEqual([]);
  });
});

describe("dive_answer verdict check", () => {
  it("lets the database store every verdict the judge can give", () => {
    const migrations = new URL("../../prisma/migrations/", import.meta.url);
    const latest = readdirSync(migrations)
      .filter((name) => /^\d+_/.test(name))
      .sort()
      .map((name) => readFileSync(new URL(`${name}/migration.sql`, migrations), "utf8"))
      .filter((sql) => sql.includes('ADD CONSTRAINT "dive_answer_verdict_check"'))
      .at(-1);
    const allowed = /CHECK \("verdict" IN \(([^)]*)\)\)/.exec(latest ?? "")?.[1] ?? "";
    expect(allowed.match(/'[a-z]+'/g)?.map((value) => value.slice(1, -1))).toEqual([
      "valid",
      ...MISS_REASONS,
    ]);
  });
});
