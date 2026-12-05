import {
  continentOf,
  CONTINENT_NAMES,
  countryName,
  type Continent,
} from "../../lib/geo/countries.js";
import { inNyc } from "../../lib/geo/nyc.js";
import type { PlaceFacts } from "../../lib/places/index.js";

/** Where a question's answer must be. Country codes are ISO 3166-1 alpha-2, upper case. */
export type Area =
  | { kind: "nyc" }
  | { kind: "city"; name: string; countryCode: string }
  | { kind: "country"; codes: readonly string[] }
  | { kind: "continent"; continents: readonly Continent[] }
  | { kind: "excludeCountries"; codes: readonly string[] }
  | { kind: "world" };

const sameName = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" }) === 0;

/** A place whose country Google did not give is outside every area but NYC and the world. */
export function inArea(area: Area, place: PlaceFacts): boolean {
  const code = place.country?.code;
  switch (area.kind) {
    case "nyc":
      return inNyc(place.location, place.address);
    case "city":
      return code === area.countryCode && !!place.locality && sameName(place.locality, area.name);
    case "country":
      return !!code && area.codes.includes(code);
    case "continent": {
      const continent = code ? continentOf(code) : null;
      return !!continent && area.continents.includes(continent);
    }
    case "excludeCountries":
      return !!code && !area.codes.includes(code);
    case "world":
      return true;
  }
}

const anyOf = new Intl.ListFormat("en", { type: "disjunction" });
const allOf = new Intl.ListFormat("en", { type: "conjunction" });

/** The area as a phrase, such as "in Asia or Europe" or "outside France". */
export function describeArea(area: Area): string {
  switch (area.kind) {
    case "nyc":
      return "in New York City";
    case "city":
      return `in ${area.name}, ${countryName(area.countryCode)}`;
    case "country":
      return `in ${anyOf.format(area.codes.map(countryName))}`;
    case "continent":
      return `in ${anyOf.format(area.continents.map((continent) => CONTINENT_NAMES[continent]))}`;
    case "excludeCountries":
      return `outside ${allOf.format(area.codes.map(countryName))}`;
    case "world":
      return "anywhere in the world";
  }
}
