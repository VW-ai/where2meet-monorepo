import { memo } from 'react';
import { WORLD_H, WORLD_W, NEAR_FACTOR } from './street';

const INK = '#5b5246';
const SKY = '#f3ede3';
const PAPER = '#fbf8f3';
const SIDEWALK = '#e4dccd';
const CURB = '#d4cab8';
const ROAD = '#d3ccc0';
const LIGHT = '#f3cf72';
const LEAF = '#b8c29f';
const LEAF_DARK = '#a3ae8a';
const TRUNK = '#8c7a68';
const MAP_EDGE = 1330;

function Windows({
  x,
  y,
  cols,
  rows,
  w,
  h,
  gx,
  gy,
  fill,
  lit = [],
}: {
  x: number;
  y: number;
  cols: number;
  rows: number;
  w: number;
  h: number;
  gx: number;
  gy: number;
  fill: string;
  lit?: number[];
}) {
  return (
    <g>
      {Array.from({ length: rows * cols }, (_, index) => (
        <rect
          key={index}
          x={x + (index % cols) * (w + gx)}
          y={y + Math.floor(index / cols) * (h + gy)}
          width={w}
          height={h}
          rx={1.5}
          fill={lit.includes(index) ? LIGHT : fill}
        />
      ))}
    </g>
  );
}

function Person({
  x,
  body,
  head,
  tall = 0,
}: {
  x: number;
  body: string;
  head: string;
  tall?: number;
}) {
  return (
    <g>
      <rect x={x - 7} y={206 - tall} width={14} height={42 + tall} rx={7} fill={body} />
      <circle cx={x} cy={198 - tall} r={6.5} fill={head} />
    </g>
  );
}

function Tree({ x, y = 236, r = 26 }: { x: number; y?: number; r?: number }) {
  return (
    <g>
      <rect x={x - 2.5} y={y - 70} width={5} height={70} rx={2} fill={TRUNK} />
      <circle cx={x - r * 0.55} cy={y - 78} r={r * 0.75} fill={LEAF_DARK} />
      <circle cx={x + r * 0.5} cy={y - 82} r={r * 0.8} fill={LEAF_DARK} />
      <circle cx={x} cy={y - 96} r={r} fill={LEAF} />
    </g>
  );
}

function Lamp({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 1.5} y={150} width={3} height={88} fill={INK} />
      <path d={`M${x} 152q0-8 12-8`} stroke={INK} strokeWidth={3} fill="none" />
      <rect x={x + 9} y={143} width={12} height={5} rx={2} fill={INK} />
    </g>
  );
}

function Awning({ x, w, y, color }: { x: number; w: number; y: number; color: string }) {
  const stripes = Math.floor(w / 12);
  return (
    <g>
      <path d={`M${x} ${y}h${w}l-6 16H${x + 6}z`} fill={color} />
      {Array.from({ length: stripes }, (_, index) =>
        index % 2 === 0 ? null : (
          <path
            key={index}
            d={`M${x + index * 12} ${y}h12l-0.5 16h-12z`}
            fill={PAPER}
            opacity={0.55}
          />
        )
      )}
    </g>
  );
}

function FireEscape({ x, w, levels }: { x: number; w: number; levels: number[] }) {
  return (
    <g stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round">
      {levels.map((y, index) => (
        <g key={y}>
          <path d={`M${x} ${y}h${w}`} strokeWidth={3} />
          <path d={`M${x} ${y - 14}h${w}M${x} ${y - 14}v14M${x + w} ${y - 14}v14`} />
          {index < levels.length - 1 && (
            <path
              d={`M${x + w * 0.2} ${y}L${x + w * 0.75} ${levels[index + 1] ?? y}`}
              strokeDasharray="2 3"
            />
          )}
        </g>
      ))}
    </g>
  );
}

function bulbs(): { x: number; y: number }[] {
  const from = { x: 800, y: 112 };
  const control = { x: 950, y: 172 };
  const to = { x: 1104, y: 104 };
  return Array.from({ length: 13 }, (_, index) => {
    const t = (index + 0.5) / 13;
    const u = 1 - t;
    return {
      x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
      y: u * u * from.y + 2 * u * t * control.y + t * t * to.y + 4,
    };
  });
}

function Cab({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} 294v-12q0-5 5-5h14l9-9h30l10 9h14q5 0 5 5v12z`} fill="#e6bd52" />
      <path d={`M${x + 31} 271h12v8h-19zM${x + 47} 271h10l7 8h-17z`} fill={SKY} />
      <rect x={x + 37} y={262} width={14} height={6} rx={2} fill={PAPER} />
      <path d={`M${x} 286h87`} stroke="#d2a63e" strokeWidth={2} />
      <circle cx={x + 18} cy={295} r={6} fill="#4a453e" />
      <circle cx={x + 70} cy={295} r={6} fill="#4a453e" />
    </g>
  );
}

function Ground() {
  return (
    <g>
      <rect x={0} y={236} width={MAP_EDGE} height={34} fill={SIDEWALK} />
      <rect x={0} y={270} width={1112} height={4} fill={CURB} />
      <rect x={0} y={274} width={784} height={46} fill={ROAD} />
      <rect x={784} y={270} width={328} height={50} fill="#dad1c2" />
      <rect x={1112} y={236} width={MAP_EDGE - 1112} height={84} fill="#e2d7c3" />
      <path
        d="M8 297h40M88 297h40M168 297h40M248 297h40M328 297h40"
        stroke={PAPER}
        strokeWidth={3}
      />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <rect key={index} x={414 + index * 7} y={276} width={4} height={42} fill="#ece5d9" />
      ))}
      <ellipse cx={1010} cy={292} rx={34} ry={5} fill="#cdd3cf" />
      <path d="M840 282l10 4M900 300l14-3M1060 284l8 6" stroke="#cbbfac" strokeWidth={2} />
    </g>
  );
}

function MainDrag() {
  return (
    <g>
      <rect x={0} y={76} width={120} height={160} fill="#e5dccd" />
      <Windows x={12} y={90} cols={4} rows={4} w={16} h={12} gx={10} gy={10} fill="#d6ccbb" />
      <rect x={6} y={190} width={108} height={46} fill="#cbd3d0" />
      <Awning x={2} w={116} y={176} color="#dd8279" />
      <rect x={120} y={18} width={130} height={218} fill="#ddd2c0" />
      {[0, 1, 2, 3, 4].map((index) => (
        <rect
          key={index}
          x={132 + index * 24}
          y={30}
          width={12}
          height={140}
          rx={2}
          fill="#cfc4b1"
        />
      ))}
      <rect x={126} y={190} width={118} height={46} fill="#c4cdca" />
      <Awning x={124} w={122} y={176} color="#e9a69e" />
      <rect x={250} y={96} width={130} height={140} fill="#e9e1d4" />
      <Windows x={262} y={110} cols={5} rows={2} w={14} h={12} gx={10} gy={10} fill="#d9cfbe" />
      <rect x={256} y={166} width={118} height={14} rx={3} fill="#c9534b" />
      <rect x={258} y={190} width={114} height={46} fill="#cbd3d0" />
      <path d="M315 190v46" stroke="#e9e1d4" strokeWidth={4} />
      <rect x={380} y={120} width={80} height={116} fill="#dfd5c4" />
      <Windows x={392} y={134} cols={3} rows={2} w={14} h={14} gx={10} gy={12} fill="#d2c7b5" />
      <Person x={34} body="#c9b9a8" head="#ad9886" />
      <Person x={54} body="#d6b2a4" head="#b39d8c" tall={4} />
      <Person x={150} body="#b9ab9c" head="#a8937f" />
      <Person x={174} body="#cfc2b2" head="#b6a291" tall={6} />
      <Person x={196} body="#d9b3a5" head="#ad9886" />
      <Person x={292} body="#c3b4a4" head="#a8937f" tall={3} />
      <Person x={316} body="#d1c0ae" head="#b39d8c" />
      <Lamp x={232} />
      <g>
        <path d="M388 210h64v26h-64z" fill="#cfc6b6" />
        <path d="M388 210h64M388 222h64" stroke={INK} strokeWidth={2} />
        <rect x={389} y={196} width={3} height={40} fill={INK} />
        <rect x={448} y={196} width={3} height={40} fill={INK} />
        <circle cx={390.5} cy={192} r={6} fill="#8fae94" />
        <circle cx={449.5} cy={192} r={6} fill="#8fae94" />
      </g>
      <Cab x={262} />
    </g>
  );
}

function Brownstone({ x, tone }: { x: number; tone: string }) {
  return (
    <g>
      <rect x={x} y={92} width={92} height={144} fill={tone} />
      <rect x={x - 3} y={86} width={98} height={9} rx={2} fill="#a98571" />
      <Windows x={x + 10} y={106} cols={3} rows={2} w={16} h={24} gx={10} gy={14} fill="#efe6d8" />
      <rect x={x + 10} y={182} width={16} height={22} rx={1.5} fill="#efe6d8" />
      <rect x={x + 56} y={166} width={22} height={36} rx={11} fill="#7d6252" />
      <path d={`M${x + 54} 202h26v4H${x + 54}z`} fill="#a98571" />
      <path d={`M${x + 54} 206h26v30H${x + 30}v-6h6v-6h6v-6h6v-6h6z`} fill="#b5917b" />
      <path d={`M${x + 54} 196L${x + 28} 230`} stroke={INK} strokeWidth={2} />
    </g>
  );
}

function SideStreet() {
  return (
    <g>
      <Brownstone x={462} tone="#c9a28a" />
      <Brownstone x={556} tone="#c39a82" />
      <Brownstone x={650} tone="#cfaa93" />
      <Tree x={548} />
      <Tree x={700} r={22} />
      <rect x={744} y={130} width={44} height={106} fill="#ddd0bd" />
      <Awning x={740} w={50} y={176} color="#dd8279" />
      <rect x={748} y={196} width={34} height={28} rx={2} fill="#cbd3d0" />
      {[0, 1, 2, 3].map((index) => (
        <circle
          key={index}
          cx={753 + index * 8}
          cy={221}
          r={3.5}
          fill={['#e6bd52', '#c9534b', '#a3ae8a', '#e9a69e'][index]}
        />
      ))}
      <path
        d="M764 212c0-3 1-6 2-7l2 3h3l2-3c1 1 2 4 2 7 0 4-2 6-5.5 6s-5.5-2-5.5-6z"
        fill="#2c2a27"
      />
      <path d="M596 294v-10q0-5 6-6l10-8h34l10 8q8 1 8 6v10z" fill="#bcc3b8" />
      <circle cx={612} cy={295} r={6} fill="#4a453e" />
      <circle cx={652} cy={295} r={6} fill="#4a453e" />
    </g>
  );
}

function BackAlley() {
  return (
    <g>
      <rect x={784} y={30} width={118} height={206} fill="#bf9282" />
      <rect x={902} y={60} width={40} height={176} fill="#a27a6b" />
      <rect x={942} y={50} width={170} height={186} fill="#b98a79" />
      <Windows
        x={800}
        y={48}
        cols={3}
        rows={4}
        w={16}
        h={22}
        gx={18}
        gy={26}
        fill="#a97c6c"
        lit={[4, 9]}
      />
      <Windows
        x={960}
        y={66}
        cols={4}
        rows={3}
        w={16}
        h={22}
        gx={22}
        gy={28}
        fill="#a57768"
        lit={[2]}
      />
      <FireEscape x={796} w={70} levels={[96, 144, 192]} />
      <FireEscape x={1000} w={80} levels={[112, 160]} />
      <rect x={908} y={182} width={28} height={54} rx={3} fill="#6f5546" />
      <circle cx={930} cy={210} r={2} fill={LIGHT} />
      <rect x={916} y={168} width={12} height={8} rx={2} fill={LIGHT} />
      <path d="M800 112Q950 172 1104 104" stroke={INK} strokeWidth={1.5} fill="none" />
      {bulbs().map((bulb) => (
        <circle key={bulb.x} cx={bulb.x} cy={bulb.y} r={3.5} fill={LIGHT} />
      ))}
      <rect x={1030} y={206} width={62} height={32} rx={3} fill="#9fae9f" />
      <rect x={1026} y={200} width={70} height={8} rx={3} fill="#8c9b8c" />
      <circle cx={1004} cy={228} r={10} fill="#8f8a80" />
      <circle cx={1016} cy={232} r={7} fill="#a39d92" />
      <Lamp x={862} />
    </g>
  );
}

function OffTheMap() {
  return (
    <g>
      <rect x={MAP_EDGE} y={0} width={WORLD_W - MAP_EDGE} height={WORLD_H} fill={PAPER} />
      <g fill="none" stroke="#e7dfd1" strokeWidth={1.5} strokeDasharray="3 5">
        <ellipse cx={1470} cy={150} rx={90} ry={60} />
        <ellipse cx={1470} cy={150} rx={56} ry={36} />
        <ellipse cx={1470} cy={150} rx={22} ry={14} />
      </g>
      <path
        d={`M${MAP_EDGE} 262q60 6 100-2t90 4`}
        stroke="#d9cdb9"
        strokeWidth={3}
        strokeDasharray="2 9"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={`M${MAP_EDGE} 0V${WORLD_H}`}
        stroke="#cbbfa9"
        strokeWidth={2}
        strokeDasharray="7 7"
      />
      <path d="M1112 236V120h40v-8h36v14h30v-10h40v14h26v106z" fill="#d8cdbb" />
      <rect x={1130} y={140} width={20} height={9} fill="#cfc2ad" />
      <rect x={1176} y={160} width={20} height={9} fill="#cfc2ad" />
      <rect x={1252} y={150} width={20} height={9} fill="#cfc2ad" />
      <path d="M1208 236v-38a14 14 0 0 1 28 0v38z" fill="#7d6252" />
      <circle cx={1252} cy={196} r={18} fill={LIGHT} opacity={0.25} />
      <circle cx={1252} cy={196} r={10} fill={LIGHT} opacity={0.4} />
      <path d="M1246 188h12v14h-12z" fill={LIGHT} />
      <path d="M1244 186h16M1252 180v6" stroke={INK} strokeWidth={2} />
      <path
        d="M1116 236c4-30 0-52 10-80s4-30 14-40M1290 236c-6-26 2-40-6-62s6-34 0-50"
        stroke="#9fae86"
        strokeWidth={3}
        fill="none"
      />
      {[1124, 1140, 1288, 1280].map((x, index) => (
        <ellipse
          key={x}
          cx={x + (index % 2) * 6}
          cy={150 + index * 18}
          rx={7}
          ry={4}
          fill={LEAF}
          transform={`rotate(-25 ${x} ${150 + index * 18})`}
        />
      ))}
      <circle cx={1310} cy={226} r={20} fill={LEAF_DARK} />
      <circle cx={1290} cy={232} r={14} fill={LEAF} />
      <circle cx={1330} cy={234} r={12} fill={LEAF} />
      {[1120, 1150, 1178, 1268, 1298, 1346, 1362].map((x, index) => (
        <path
          key={x}
          d={`M${x} 238q-2-14 -8-${18 + (index % 3) * 6}M${x} 238q2-12 7-${16 + (index % 2) * 8}`}
          stroke="#9fae86"
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </g>
  );
}

export const MidLayer = memo(function MidLayer() {
  return (
    <svg
      viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <Ground />
      <MainDrag />
      <SideStreet />
      <BackAlley />
      <OffTheMap />
    </svg>
  );
});

export const FarLayer = memo(function FarLayer() {
  return (
    <svg
      viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <g fill="#e6ddcf">
        <path d="M0 236V90h40V60h34v176zM90 236V40h30v-26h10V0h4v14h10v26h30v196zM190 236V110h50v126z" />
        <path d="M250 236V80h40v-14h20v170zM330 236V120h30V96h26v140zM400 236V130h60v106z" />
        <path d="M470 236V140h40v96zM520 236V112h46v124z" />
      </g>
      <g fill="#e0d6c6">
        <path d="M486 140v-22h18v22zM494 118v-6h2v6zM544 112v-26h22v26z" />
        <path d="M590 236V150h60v86z" />
        <path d="M606 150v-18q11-8 22 0v18z" />
        <path d="M612 132l4-10h12l4 10" />
      </g>
      <circle cx={760} cy={70} r={18} fill="#ece4d6" />
      <g fill="#e8e0d2">
        <path d="M660 236q60-50 130-30t140 0 160 10V236z" />
        <path d="M880 236q50-28 110-18t120-6 100 24z" />
      </g>
    </svg>
  );
});

const NEAR_W = WORLD_W * NEAR_FACTOR;

export const NearLayer = memo(function NearLayer() {
  return (
    <svg
      viewBox={`0 0 ${NEAR_W} ${WORLD_H}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect x={0} y={302} width={NEAR_W} height={18} fill={SIDEWALK} />
      <rect x={0} y={300} width={NEAR_W} height={3} fill={CURB} />
      <g>
        <path d="M160 302v-20q0-8 8-8t8 8v20z" fill="#c9534b" />
        <rect x={156} y={284} width={24} height={5} rx={2.5} fill="#c9534b" />
        <rect x={430} y={276} width={22} height={26} rx={3} fill="#9fae9f" />
        <rect x={456} y={280} width={18} height={22} rx={3} fill="#e6bd52" />
        <rect x={560} y={286} width={3} height={16} fill={INK} />
        <rect x={557} y={278} width={9} height={10} rx={3} fill={INK} />
      </g>
      <g>
        <ellipse cx={690} cy={302} rx={30} ry={6} fill="#cfc2ad" />
        <circle cx={680} cy={294} r={6} fill="#e9a69e" />
        <circle cx={694} cy={292} r={7} fill="#dd8279" />
        <circle cx={706} cy={296} r={5} fill="#e9a69e" />
        <path d="M862 302v-14h22v14z" fill="#c4b3a0" />
      </g>
      <g>
        <circle cx={1110} cy={294} r={11} fill="#8f8a80" />
        <circle cx={1126} cy={298} r={8} fill="#a39d92" />
        <path d="M1220 302v-18h30v18z" fill="#bcae9c" />
      </g>
      <g stroke="#9fae86" strokeWidth={3} strokeLinecap="round" fill="none">
        {[1400, 1420, 1446, 1470, 1520, 1600, 1626].map((x, index) => (
          <path
            key={x}
            d={`M${x} 304q-4-16-12-${22 + (index % 3) * 8}M${x} 304q3-14 10-${18 + (index % 2) * 10}`}
          />
        ))}
      </g>
      <circle cx={1500} cy={300} r={16} fill={LEAF_DARK} />
      <circle cx={1484} cy={304} r={11} fill={LEAF} />
    </svg>
  );
});
