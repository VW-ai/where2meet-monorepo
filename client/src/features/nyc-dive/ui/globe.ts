import { ROUND_MAX_BLOCKS } from '../model/dive';
import { LAND_COLS, LAND_MASK, LAND_ROWS } from './land-mask';
import { spotOf, START } from './street';

/**
 * The world walk starts in Times Square, where everyone goes, and each round walks out along its
 * own bearing. The API sends blocks, not coordinates, so blocks set how far the cat walks.
 */
export const HOME = { lat: 40.758, lng: -73.985 };
export const ARC_DEGREES = 72;
export const RING_BLOCKS = [25, 50, 75] as const;
const FIRST_BEARING = 70;

const RAD = Math.PI / 180;
const FULL_SPOT = spotOf(ROUND_MAX_BLOCKS) - START;

export const arcOfBlocks = (blocks: number) => (ARC_DEGREES * blocks) / ROUND_MAX_BLOCKS;
export const arcOfSpot = (spot: number) => (ARC_DEGREES * (spot - START)) / FULL_SPOT;
export const bearingOf = (lane: number, lanes: number) =>
  FIRST_BEARING + (360 * lane) / Math.max(1, lanes);

/** The gap between two walks closest to straight down from home, where zone names fit. */
export function labelBearing(lanes: number): number {
  const gaps = Array.from({ length: Math.max(1, lanes) }, (_, lane) =>
    bearingOf(lane + 0.5, lanes)
  );
  const down = (bearing: number) => Math.abs(((bearing - 180 + 540) % 360) - 180);
  return gaps.reduce((best, gap) => (down(gap) < down(best) ? gap : best));
}

/** The zone a point this far from home is in, 0 for Main drag to 3 for Off the map. */
export const zoneOfArc = (arc: number) =>
  RING_BLOCKS.filter((blocks) => arc >= arcOfBlocks(blocks)).length;

let land: Uint8Array | null = null;

export function isLand(lat: number, lng: number): boolean {
  if (!land) land = Uint8Array.from(atob(LAND_MASK), (char) => char.charCodeAt(0));
  const row = Math.min(LAND_ROWS - 1, Math.max(0, Math.floor(((90 - lat) / 180) * LAND_ROWS)));
  const wrapped = ((((lng + 180) % 360) + 360) % 360) / 360;
  const col = Math.min(LAND_COLS - 1, Math.floor(wrapped * LAND_COLS));
  const cell = row * LAND_COLS + col;
  return ((land[cell >> 3] ?? 0) >> (cell & 7)) % 2 === 1;
}

const LAT0 = HOME.lat * RAD;
const LNG0 = HOME.lng * RAD;
const UP = [Math.cos(LAT0) * Math.cos(LNG0), Math.cos(LAT0) * Math.sin(LNG0), Math.sin(LAT0)];
const EAST = [-Math.sin(LNG0), Math.cos(LNG0), 0];
const NORTH = [-Math.sin(LAT0) * Math.cos(LNG0), -Math.sin(LAT0) * Math.sin(LNG0), Math.cos(LAT0)];

/**
 * A point in the walk's frame, where home is +y, east of home is +x and south of home is +z,
 * as a latitude and longitude.
 */
export function latLngOfLocal(x: number, y: number, z: number): { lat: number; lng: number } {
  const v = [0, 1, 2].map(
    (axis) => x * (EAST[axis] ?? 0) + y * (UP[axis] ?? 0) - z * (NORTH[axis] ?? 0)
  );
  const length = Math.hypot(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0) || 1;
  return {
    lat: Math.asin((v[2] ?? 0) / length) / RAD,
    lng: Math.atan2(v[1] ?? 0, v[0] ?? 0) / RAD,
  };
}
