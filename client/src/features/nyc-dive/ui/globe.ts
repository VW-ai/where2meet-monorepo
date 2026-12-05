import { ROUND_MAX_BLOCKS } from '../model/dive';
import { LAND_COLS, LAND_MASK, LAND_ROWS } from './land-mask';
import { spotOf, START } from './street';

/**
 * The world walk starts in Times Square, where everyone goes. Each round walks out along the
 * great circle toward its answer, for as far as its blocks say, and the pin goes where the answer
 * really is. A round with no answer, or no coordinates, keeps a bearing of its own.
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

export interface LatLng {
  lat: number;
  lng: number;
}

/** Where a point is seen from home: the bearing to set off on and the arc to it, in degrees. */
export interface FromHome {
  bearing: number;
  arc: number;
}

export function fromHome({ lat, lng }: LatLng): FromHome {
  const from = HOME.lat * RAD;
  const to = lat * RAD;
  const across = (lng - HOME.lng) * RAD;
  const cosArc = Math.sin(from) * Math.sin(to) + Math.cos(from) * Math.cos(to) * Math.cos(across);
  const bearing = Math.atan2(
    Math.sin(across) * Math.cos(to),
    Math.cos(from) * Math.sin(to) - Math.sin(from) * Math.cos(to) * Math.cos(across)
  );
  return {
    bearing: (((bearing / RAD) % 360) + 360) % 360,
    arc: Math.acos(Math.min(1, Math.max(-1, cosArc))) / RAD,
  };
}

/** A pin where an answer really is, which may be nearer or farther than its walk. */
export interface GlobePin extends FromHome {
  key: string;
  color: string;
}

/** Each round's bearing: toward its answer when the answer has coordinates. */
export function laneBearings(locations: readonly (LatLng | null)[]): number[] {
  return locations.map((location, lane) =>
    location ? fromHome(location).bearing : bearingOf(lane, locations.length)
  );
}

/** The gap between two walks closest to straight down from home, where zone names fit. */
export function labelBearing(bearings: readonly number[]): number {
  const sorted = [...bearings]
    .map((bearing) => ((bearing % 360) + 360) % 360)
    .sort((a, b) => a - b);
  const gaps = sorted.map((bearing, index) => {
    const next = index + 1 < sorted.length ? (sorted[index + 1] ?? 0) : (sorted[0] ?? 0) + 360;
    return (bearing + next) / 2;
  });
  const down = (bearing: number) => Math.abs(((bearing - 180 + 540) % 360) - 180);
  return gaps.reduce((best, gap) => (down(gap) < down(best) ? gap : best), 180);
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

export type Vec3 = [number, number, number];

/** A point an arc from home along a bearing, in the walk's frame on the unit sphere. */
export function localOf(bearing: number, arc: number): Vec3 {
  const b = bearing * RAD;
  const a = arc * RAD;
  return [Math.sin(a) * Math.sin(b), Math.cos(a), -Math.sin(a) * Math.cos(b)];
}

const CANDIDATE_VIEWS = 800;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The direction to face for a view of home and every pin at once: of the average direction and
 * an even spread of others, the one whose farthest point sits highest above the horizon. With
 * every answer near home it is the average, which is close to home itself.
 */
export function viewCenter(points: readonly FromHome[]): Vec3 {
  const all: Vec3[] = [[0, 1, 0], ...points.map(({ bearing, arc }) => localOf(bearing, arc))];
  const sum = all.reduce<Vec3>(
    (total, [x, y, z]) => [total[0] + x, total[1] + y, total[2] + z],
    [0, 0, 0]
  );
  const length = Math.hypot(...sum);
  const mean: Vec3 =
    length < 1e-6 ? [0, 1, 0] : [sum[0] / length, sum[1] / length, sum[2] / length];
  const lowest = (center: Vec3) => Math.min(...all.map((point) => dot(point, center)));
  let best = mean;
  let bestLow = lowest(mean);
  for (let index = 0; index < CANDIDATE_VIEWS; index += 1) {
    // A Fibonacci lattice spreads the candidates evenly over the sphere.
    const y = 1 - (2 * (index + 0.5)) / CANDIDATE_VIEWS;
    const ring = Math.sqrt(1 - y * y);
    const turn = index * Math.PI * (3 - Math.sqrt(5));
    const candidate: Vec3 = [ring * Math.cos(turn), y, ring * Math.sin(turn)];
    const low = lowest(candidate);
    if (low > bestLow + 0.05) {
      best = candidate;
      bestLow = low;
    }
  }
  return best;
}

/** The rotation that turns `center` to the top (+y), or with `back` the top to `center`. */
export function turnToTop(center: Vec3, back = false): (point: Vec3) => Vec3 {
  const [cx, cy, cz] = center;
  // Rodrigues' formula about center × up, through the angle between them.
  const length = Math.hypot(cz, cx);
  const cos = cy;
  if (length < 1e-9) return cos > 0 ? (point) => point : ([x, y, z]) => [x, -y, -z];
  const sin = back ? -length : length;
  const [kx, ky, kz] = [-cz / length, 0, cx / length];
  return ([x, y, z]) => {
    const dot = kx * x + ky * y + kz * z;
    const cross: Vec3 = [ky * z - kz * y, kz * x - kx * z, kx * y - ky * x];
    return [
      x * cos + cross[0] * sin + kx * dot * (1 - cos),
      y * cos + cross[1] * sin + ky * dot * (1 - cos),
      z * cos + cross[2] * sin + kz * dot * (1 - cos),
    ];
  };
}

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
