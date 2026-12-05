import type { GeoPoint } from "../places/types.js";

const NYC_ROUGH_BOX = { south: 40.49, north: 40.92, west: -74.26, east: -73.7 };
const NY_ADDRESS = /,\s*NY\s+(\d{5})\b/;

export const BOROUGHS = ["Manhattan", "Brooklyn", "Queens", "Bronx", "Staten Island"] as const;
export type Borough = (typeof BOROUGHS)[number];

const BOROUGH_BY_ZIP_PREFIX: Readonly<Record<string, Borough>> = {
  "100": "Manhattan",
  "101": "Manhattan",
  "102": "Manhattan",
  "103": "Staten Island",
  "104": "Bronx",
  "112": "Brooklyn",
  "111": "Queens",
  "113": "Queens",
  "114": "Queens",
  "116": "Queens",
  "11004": "Queens",
  "11005": "Queens",
};

export function inNyc({ lat, lng }: GeoPoint, address: string): boolean {
  return (
    NY_ADDRESS.test(address) &&
    lat >= NYC_ROUGH_BOX.south &&
    lat <= NYC_ROUGH_BOX.north &&
    lng >= NYC_ROUGH_BOX.west &&
    lng <= NYC_ROUGH_BOX.east
  );
}

/**
 * Google writes most Queens addresses with the neighborhood ("Ridgewood, NY 11385") and
 * Manhattan ones as "New York, NY", so the ZIP code names the borough, not the city.
 */
export function boroughOf(address: string): Borough | null {
  const zip = NY_ADDRESS.exec(address)?.[1];
  if (!zip) return null;
  return BOROUGH_BY_ZIP_PREFIX[zip] ?? BOROUGH_BY_ZIP_PREFIX[zip.slice(0, 3)] ?? null;
}
