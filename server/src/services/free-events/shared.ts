/**
 * Text and place checks every free event adapter applies the same way.
 * @module services/free-events/shared
 */

/** A dollar sign before a number means the listing charges for something. */
export const PRICE = /\$\s?\d/;

/** NYC's five boroughs fit inside this box; a coordinate outside it is a typo or another city. */
const NYC_BOUNDS = { minLat: 40.4, maxLat: 41.0, minLng: -74.3, maxLng: -73.6 };

const MAX_CODE_POINT = 0x10ffff;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/**
 * Replaces HTML entities such as `&amp;` and `&#8217;` with the characters they name.
 * @param text - Text as a listing writes it
 * @returns The text with every known entity decoded, unknown names as written and
 *   numbers past the last code point removed
 */
export function decodeEntities(text: string): string {
  return text.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
    if (!code.startsWith("#")) {
      return ENTITIES[code.toLowerCase()] ?? match;
    }
    const hex = code[1] === "x" || code[1] === "X";
    const point = parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
    // Listings carry broken emoji entities; fromCodePoint throws past U+10FFFF and would sink
    // the source, and the raw entity is noise in a title.
    return point <= MAX_CODE_POINT ? String.fromCodePoint(point) : "";
  });
}

/**
 * Says whether a point lies in New York City.
 * @param lat - Latitude
 * @param lng - Longitude
 * @returns True inside the city's bounding box
 */
export function isInNyc(lat: number, lng: number): boolean {
  return (
    lat >= NYC_BOUNDS.minLat &&
    lat <= NYC_BOUNDS.maxLat &&
    lng >= NYC_BOUNDS.minLng &&
    lng <= NYC_BOUNDS.maxLng
  );
}
