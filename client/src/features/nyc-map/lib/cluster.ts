/**
 * Groups pins that would overlap at a zoom level, by their distance in screen pixels.
 * Pure Web Mercator math, so it runs without Google Maps and in tests.
 */

export interface GeoPoint {
  id: string;
  lat: number;
  lng: number;
}

export type MapMarker =
  | { kind: 'pin'; point: GeoPoint }
  | { kind: 'cluster'; points: GeoPoint[]; lat: number; lng: number };

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Markers closer than this many pixels crowd each other. A pin is 44 px tall, a bubble 48 wide plus its badge. */
export const CLUSTER_RADIUS = 56;

const TILE = 256;

function project({ lat, lng }: Omit<GeoPoint, 'id'>, zoom: number) {
  const scale = TILE * 2 ** zoom;
  const sin = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function unproject(x: number, y: number, zoom: number): google.maps.LatLngLiteral {
  const scale = TILE * 2 ** zoom;
  const n = Math.PI * (1 - (2 * y) / scale);
  return { lat: (Math.atan(Math.sinh(n)) * 180) / Math.PI, lng: (x / scale) * 360 - 180 };
}

/**
 * Merges the two closest groups while their centers sit within `radius` pixels, so no
 * bubble or pin covers another. Groups keep the input order of their first point, so
 * the result is stable across renders.
 */
export function clusterPoints(
  points: readonly GeoPoint[],
  zoom: number,
  radius = CLUSTER_RADIUS
): MapMarker[] {
  const groups = points.map((point) => ({ points: [point], ...project(point, zoom) }));
  for (;;) {
    let closest: { i: number; j: number; distance: number } | null = null;
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const distance = Math.hypot(groups[i].x - groups[j].x, groups[i].y - groups[j].y);
        if (distance < radius && (!closest || distance < closest.distance)) {
          closest = { i, j, distance };
        }
      }
    }
    if (!closest) break;
    const [a, b] = [groups[closest.i], groups[closest.j]];
    const total = a.points.length + b.points.length;
    groups[closest.i] = {
      points: [...a.points, ...b.points],
      x: (a.x * a.points.length + b.x * b.points.length) / total,
      y: (a.y * a.points.length + b.y * b.points.length) / total,
    };
    groups.splice(closest.j, 1);
  }
  return groups.map(
    (group): MapMarker =>
      group.points.length === 1
        ? { kind: 'pin', point: group.points[0] }
        : { kind: 'cluster', points: group.points, ...unproject(group.x, group.y, zoom) }
  );
}

/**
 * The camera that fits every point inside the padded view, as `fitBounds` would,
 * capped at `maxZoom`. Points that share a spot get `maxZoom`.
 */
export function fitCamera(
  points: readonly GeoPoint[],
  view: { width: number; height: number },
  padding: Padding,
  maxZoom: number
): { center: google.maps.LatLngLiteral; zoom: number } {
  const world = points.map((point) => project(point, 0));
  const xs = world.map((p) => p.x);
  const ys = world.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const width = Math.max(view.width - padding.left - padding.right, 1);
  const height = Math.max(view.height - padding.top - padding.bottom, 1);
  const fit = Math.log2(Math.min(width / (maxX - minX), height / (maxY - minY)));
  const zoom = Math.min(Math.floor(fit), maxZoom);
  // The padded box sits off center, so the camera shifts the other way.
  const scale = 2 ** zoom;
  const x = (minX + maxX) / 2 - (padding.left - padding.right) / 2 / scale;
  const y = (minY + maxY) / 2 - (padding.top - padding.bottom) / 2 / scale;
  return { center: unproject(x, y, 0), zoom };
}

/** Offsets in pixels that place `count` pins on a ring, starting at the top. */
export function spreadOffsets(count: number, size: number): { dx: number; dy: number }[] {
  const radius = Math.max(size * 0.9, (count * size * 1.05) / (2 * Math.PI));
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
    return { dx: radius * Math.cos(angle), dy: radius * Math.sin(angle) };
  });
}
