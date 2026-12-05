/**
 * ISO 3166-1 alpha-2 country codes by continent, after the UN M49 geoscheme. M49's Americas
 * splits into North America (Northern America, Central America, the Caribbean) and South
 * America, and Antarctica gets its own continent. A country that spans two continents keeps
 * the one M49 gives it: Russia is in Europe, Turkey, Cyprus and Kazakhstan are in Asia, Egypt
 * is in Africa. Taiwan, which M49 leaves out, is in Asia.
 * @module lib/geo/countries
 */

export const CONTINENTS = ["AF", "AN", "AS", "EU", "NA", "OC", "SA"] as const;
export type Continent = (typeof CONTINENTS)[number];

const CODES_BY_CONTINENT: Readonly<Record<Continent, string>> = {
  AF:
    "DZ EG LY MA SD TN EH IO BI KM DJ ER ET TF KE MG MW MU YT MZ RE RW SC SO SS UG TZ ZM ZW " +
    "AO CM CF TD CG CD GQ GA ST BW SZ LS NA ZA BJ BF CV CI GM GH GN GW LR ML MR NE NG SH SN SL TG",
  AN: "AQ",
  AS:
    "KZ KG TJ TM UZ CN HK MO KP JP MN KR TW BN KH ID LA MY MM PH SG TH TL VN AF BD BT IN IR MV " +
    "NP PK LK AM AZ BH CY GE IQ IL JO KW LB OM QA SA PS SY TR AE YE",
  EU:
    "BY BG CZ HU PL MD RO RU SK UA AX DK EE FO FI GG IS IE IM JE LV LT NO SJ SE GB AL AD BA HR " +
    "GI GR VA IT MT ME MK PT SM RS SI ES AT BE FR DE LI LU MC NL CH",
  NA:
    "AI AG AW BS BB BQ VG KY CU CW DM DO GD GP HT JM MQ MS PR BL KN LC MF VC SX TT TC VI BZ CR " +
    "SV GT HN MX NI PA BM CA GL PM US",
  OC: "AU CX CC HM NZ NF FJ NC PG SB VU GU KI MH FM NR MP PW UM AS CK PF NU PN WS TK TO TV WF",
  SA: "AR BO BV BR CL CO EC FK GF GY PY PE GS SR UY VE",
};

const CONTINENT_BY_CODE: ReadonlyMap<string, Continent> = new Map(
  CONTINENTS.flatMap((continent) =>
    CODES_BY_CONTINENT[continent].split(" ").map((code) => [code, continent] as const)
  )
);

export function continentOf(countryCode: string): Continent | null {
  return CONTINENT_BY_CODE.get(countryCode.toUpperCase()) ?? null;
}

export const CONTINENT_NAMES: Readonly<Record<Continent, string>> = {
  AF: "Africa",
  AN: "Antarctica",
  AS: "Asia",
  EU: "Europe",
  NA: "North America",
  OC: "Oceania",
  SA: "South America",
};

const REGION_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

/** The English name of a country, such as "Japan" for JP, or the code when it is unknown. */
export function countryName(countryCode: string): string {
  try {
    return REGION_NAMES.of(countryCode.toUpperCase()) ?? countryCode;
  } catch {
    return countryCode;
  }
}

/** Every code {@link continentOf} knows, which is every code a country answer may name. */
export const COUNTRY_CODES: readonly string[] = [...CONTINENT_BY_CODE.keys()];

export function isCountryCode(code: string): boolean {
  return CONTINENT_BY_CODE.has(code);
}
