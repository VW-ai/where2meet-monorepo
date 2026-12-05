import { memo } from 'react';
import { isLand, RING_BLOCKS } from './globe';
import { spotOf, WORLD_H, WORLD_W } from './street';

const STEP = 4;
const TOP_LAT = 62;
const BOTTOM_LAT = 14;
const MAP_TOP = 18;
const MAP_BOTTOM = 222;
const GROUND = 236;
const ZONE_X = [0, ...RING_BLOCKS.map((blocks) => spotOf(blocks) * WORLD_W), WORLD_W];
const EDGE_X = ZONE_X[3] ?? 1330;
const LAND = ['#ddcdb4', '#e3d7c4', '#e9e0d1', '#efe9df'];
const GROUND_FILL = ['#e4dccd', '#e9e1d3', '#ede6da', '#fbf8f3'];
const SEA = '#e3ecec';

const zoneAt = (x: number) => ZONE_X.slice(1).findIndex((to) => x < to);

/** The northern land band as a dot grid, from the Pacific on the left to Japan on the right. */
const dots: string[] = (() => {
  const byZone = LAND.map(() => '');
  for (let lat = TOP_LAT; lat >= BOTTOM_LAT; lat -= STEP) {
    for (let lng = -178; lng < 180; lng += STEP) {
      if (!isLand(lat, lng)) continue;
      const x = ((lng + 180) / 360) * WORLD_W;
      const y = MAP_TOP + ((TOP_LAT - lat) / (TOP_LAT - BOTTOM_LAT)) * (MAP_BOTTOM - MAP_TOP);
      const zone = Math.max(0, zoneAt(x));
      byZone[zone] += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
    }
  }
  return byZone;
})();

/** The world walk without WebGL: a dotted world map over the four zones and the map's edge. */
export const WorldLayer = memo(function WorldLayer() {
  return (
    <svg
      viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect x={0} y={0} width={WORLD_W} height={GROUND} fill={SEA} />
      <rect x={EDGE_X} y={0} width={WORLD_W - EDGE_X} height={GROUND} fill="#fbf8f3" />
      {dots.map((path, zone) => (
        <path
          key={LAND[zone]}
          d={path}
          stroke={LAND[zone]}
          strokeWidth={10}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      {GROUND_FILL.map((fill, zone) => (
        <rect
          key={fill}
          x={ZONE_X[zone]}
          y={GROUND}
          width={(ZONE_X[zone + 1] ?? WORLD_W) - (ZONE_X[zone] ?? 0)}
          height={WORLD_H - GROUND}
          fill={fill}
        />
      ))}
      <path
        d={`M${spotOf(0) * WORLD_W} 262H${EDGE_X}`}
        stroke="#d9cdb9"
        strokeWidth={3}
        strokeDasharray="2 9"
        strokeLinecap="round"
      />
      {ZONE_X.slice(1, 3).map((x) => (
        <path key={x} d={`M${x} ${GROUND}V${WORLD_H}`} stroke="#d6c9b4" strokeWidth={2} />
      ))}
      <path d={`M${EDGE_X} 0V${WORLD_H}`} stroke="#cbbfa9" strokeWidth={2} strokeDasharray="7 7" />
    </svg>
  );
});
