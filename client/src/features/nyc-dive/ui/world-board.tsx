import { arcOfBlocks, bearingOf, isLand, labelBearing, latLngOfLocal, RING_BLOCKS } from './globe';
import { MISS_INK } from './hud';
import { PawShape } from './paw';
import { ZONE_NAMES, type Lane } from './walk-map';

const W = 360;
const H = 300;
const CX = W / 2;
const CY = H / 2;
const R = 136;
const DOT = 6;
const MIN_ARC = 5;
const RAD = Math.PI / 180;
const OCEAN = ['#c4d9dc', '#cfe0e3', '#dae7e8', '#ebf1f0'];
const LAND = ['#dccbb0', '#e3d7c4', '#eae2d4', '#f4efe6'];
const RINGS = RING_BLOCKS.map(arcOfBlocks);
const zoneOf = (arc: number) => RINGS.filter((ring) => arc >= ring).length;

/** Where a point an arc from home along a bearing lands on the board, seen from above home. */
function project(bearing: number, arc: number): [number, number] {
  const r = Math.sin(Math.min(90, arc) * RAD) * R;
  return [CX + Math.sin(bearing * RAD) * r, CY - Math.cos(bearing * RAD) * r];
}

/** Land as dots in each zone's tone, on the half of the globe that faces up from home. */
const landDots: string[] = (() => {
  const byZone = LAND.map(() => '');
  for (let y = CY - R; y <= CY + R; y += DOT) {
    for (let x = CX - R; x <= CX + R; x += DOT) {
      const dx = (x - CX) / R;
      const dy = (y - CY) / R;
      const rho = Math.hypot(dx, dy);
      if (rho > 0.98) continue;
      const lat = latLngOfLocal(dx, Math.sqrt(1 - rho * rho), dy);
      if (!isLand(lat.lat, lat.lng)) continue;
      const zone = zoneOf(Math.asin(rho) / RAD);
      byZone[zone] += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
    }
  }
  return byZone;
})();

export function Pin({
  x,
  y,
  color,
  label,
}: {
  x: number;
  y: number;
  color: string;
  label: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0C-2-4-8-8-8-14A8 8 0 1 1 8-14C8-8 2-4 0 0Z" fill={color} />
      <text
        y={-10.5}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fill="#fffdfa"
        style={{ fontFamily: 'var(--font-nyc-rounded)' }}
      >
        {label}
      </text>
    </g>
  );
}

/** The world walk's summary without WebGL: the globe from above home, a pin per walk. */
export function WorldBoard({ lanes, hidden }: { lanes: readonly Lane[]; hidden: boolean }) {
  const between = labelBearing(lanes.length);
  const zoneArcs = [0, ...RINGS, 90];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`block w-full ${hidden ? 'invisible' : ''}`}
      aria-hidden="true"
    >
      {[...OCEAN].reverse().map((fill, back) => {
        const zone = OCEAN.length - 1 - back;
        const r = Math.sin((zoneArcs[zone + 1] ?? 90) * RAD) * R;
        return <circle key={fill} cx={CX} cy={CY} r={r} fill={fill} />;
      })}
      {landDots.map((path, zone) => (
        <path key={LAND[zone]} d={path} stroke={LAND[zone]} strokeWidth={5} strokeLinecap="round" />
      ))}
      {RINGS.map((arc, ring) => (
        <circle
          key={arc}
          cx={CX}
          cy={CY}
          r={Math.sin(arc * RAD) * R}
          fill="none"
          stroke={ring === RINGS.length - 1 ? '#bfb29b' : '#d6c9b4'}
          strokeWidth={1.5}
          strokeDasharray={ring === RINGS.length - 1 ? '4 5' : undefined}
        />
      ))}
      {ZONE_NAMES.map((name, zone) => {
        const arc = zone === 0 ? 12 : ((zoneArcs[zone] ?? 0) + (zoneArcs[zone + 1] ?? 0)) / 2;
        const [x, y] = project(between, Math.min(arc, 66));
        return (
          <text
            key={name}
            x={x}
            y={y + 4}
            textAnchor="middle"
            fontSize={13}
            fontWeight={700}
            fill="#6b6457"
            stroke="#fffdfa"
            strokeWidth={3}
            paintOrder="stroke"
            style={{ fontFamily: 'var(--font-nyc-hand)' }}
          >
            {name}
          </text>
        );
      })}
      {lanes.map((lane, index) => {
        if (!lane) return null;
        const bearing = bearingOf(index, lanes.length);
        const valid = !('miss' in lane);
        const arc = valid ? Math.max(MIN_ARC, arcOfBlocks(lane.blocks)) : MIN_ARC;
        const [x, y] = project(bearing, arc);
        const length = Math.hypot(x - CX, y - CY);
        return (
          <g key={index}>
            {valid && (
              <g transform={`translate(${CX} ${CY}) rotate(${bearing - 90})`}>
                <path
                  data-road={index}
                  d={`M4 0H${length}`}
                  stroke={lane.color}
                  strokeWidth={3}
                  strokeDasharray="1 6"
                  strokeLinecap="round"
                  style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }}
                />
              </g>
            )}
            <g
              data-lane-paw={index}
              style={{ opacity: 0, transformBox: 'fill-box', transformOrigin: '50% 100%' }}
            >
              {valid ? (
                <Pin x={x} y={y + 3} color={lane.color} label={index + 1} />
              ) : (
                <g transform={`translate(${x - 9} ${y - 9}) rotate(90 9 9) scale(0.75)`}>
                  <rect width={24} height={24} rx={12} fill="#fffdfa" />
                  <PawShape color={MISS_INK} outline />
                </g>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
