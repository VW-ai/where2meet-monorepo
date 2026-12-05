import {
  arcOfBlocks,
  isLand,
  labelBearing,
  latLngOfLocal,
  localOf,
  RING_BLOCKS,
  turnToTop,
  viewCenter,
  type FromHome,
  type Vec3,
} from './globe';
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
const MIN_LABEL_FACING = 0.3;
const RAD = Math.PI / 180;
const OCEAN = '#d3e3e5';
const LAND = ['#dccbb0', '#e3d7c4', '#eae2d4', '#f4efe6'];
const RINGS = RING_BLOCKS.map(arcOfBlocks);
const zoneOf = (arc: number) => RINGS.filter((ring) => arc >= ring).length;

/** The board seen from `center`, which is home unless the pins pull the view round the globe. */
function boardView(center: Vec3) {
  const turn = turnToTop(center);
  const back = turnToTop(center, true);
  /** Where a point lands on the board; a point round the back sits on the rim. */
  const project = (bearing: number, arc: number): [number, number] => {
    const [x, y, z] = turn(localOf(bearing, arc));
    const rim = y < 0 ? Math.hypot(x, z) || 1 : 1;
    return [CX + (x / rim) * R, CY + (z / rim) * R];
  };
  const landDots = LAND.map(() => '');
  for (let y = CY - R; y <= CY + R; y += DOT) {
    for (let x = CX - R; x <= CX + R; x += DOT) {
      const dx = (x - CX) / R;
      const dy = (y - CY) / R;
      const rho = Math.hypot(dx, dy);
      if (rho > 0.98) continue;
      const [lx, ly, lz] = back([dx, Math.sqrt(1 - rho * rho), dy]);
      const { lat, lng } = latLngOfLocal(lx, ly, lz);
      if (!isLand(lat, lng)) continue;
      const zone = zoneOf(Math.acos(Math.min(1, Math.max(-1, ly))) / RAD);
      landDots[zone] += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
    }
  }
  /** A ring round home, drawn only where it faces up. */
  const ring = (arc: number) => {
    let path = '';
    let pen = false;
    for (let bearing = 0; bearing <= 360; bearing += 4) {
      const [x, y, z] = turn(localOf(bearing, arc));
      if (y < 0) {
        pen = false;
        continue;
      }
      path += `${pen ? 'L' : 'M'}${(CX + x * R).toFixed(1)} ${(CY + z * R).toFixed(1)}`;
      pen = true;
    }
    return path;
  };
  /** How squarely a point faces the viewer, from -1 round the back to 1 in the middle. */
  const facing = (bearing: number, arc: number) => turn(localOf(bearing, arc))[1];
  return { project, facing, landDots, ring };
}

const pinAt = (lane: Exclude<Lane, null>): FromHome =>
  'miss' in lane
    ? { bearing: lane.bearing, arc: MIN_ARC }
    : (lane.at ?? { bearing: lane.bearing, arc: Math.max(MIN_ARC, arcOfBlocks(lane.blocks)) });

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

/**
 * The world walk's summary without WebGL: each walk from home for its blocks and a pin where each
 * answer really is, on the globe turned so home and the pins face up together.
 */
export function WorldBoard({ lanes, hidden }: { lanes: readonly Lane[]; hidden: boolean }) {
  const { project, facing, landDots, ring } = boardView(
    viewCenter(lanes.flatMap((lane) => (lane ? [pinAt(lane)] : [])))
  );
  const between = labelBearing(lanes.map((lane) => lane?.bearing ?? 0));
  const zoneArcs = [0, ...RINGS, 90];
  const [homeX, homeY] = project(0, 0);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`block w-full ${hidden ? 'invisible' : ''}`}
      aria-hidden="true"
    >
      <circle cx={CX} cy={CY} r={R} fill={OCEAN} />
      {landDots.map((path, zone) => (
        <path key={LAND[zone]} d={path} stroke={LAND[zone]} strokeWidth={5} strokeLinecap="round" />
      ))}
      {RINGS.map((arc, index) => (
        <path
          key={arc}
          d={ring(arc)}
          fill="none"
          stroke={index === RINGS.length - 1 ? '#bfb29b' : '#d6c9b4'}
          strokeWidth={1.5}
          strokeDasharray={index === RINGS.length - 1 ? '4 5' : undefined}
        />
      ))}
      {ZONE_NAMES.map((name, zone) => {
        const arc = zone === 0 ? 12 : ((zoneArcs[zone] ?? 0) + (zoneArcs[zone + 1] ?? 0)) / 2;
        if (facing(between, Math.min(arc, 66)) < MIN_LABEL_FACING) return null;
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
        const valid = !('miss' in lane);
        const at = pinAt(lane);
        const [x, y] = project(at.bearing, at.arc);
        const walked = valid ? Math.max(MIN_ARC, arcOfBlocks(lane.blocks)) : 0;
        const [endX, endY] = project(lane.bearing, walked);
        const length = Math.hypot(endX - homeX, endY - homeY);
        const angle = Math.atan2(endY - homeY, endX - homeX) / RAD;
        return (
          <g key={index}>
            {valid && (
              <g transform={`translate(${homeX} ${homeY}) rotate(${angle})`}>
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
