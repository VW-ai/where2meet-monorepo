import type { ReactNode } from 'react';

const SKY = '#f3ede3';
const GROUND = '#e4dccd';
const INK = '#5b5246';
const LIGHT = '#f3cf72';
const ROSE = '#dd8279';
const RED = '#c9534b';
const GLASS = '#cbd3d0';
const LEAF = '#b8c29f';

function Coffee() {
  return (
    <>
      <rect x={18} y={16} width={70} height={56} fill="#e5dccd" />
      <path d="M14 30h78l-5 10H19z" fill={ROSE} />
      {[0, 2, 4, 6].map((index) => (
        <path
          key={index}
          d={`M${14 + index * 11 + 11} 30h11l-1 10h-11z`}
          fill="#fbf8f3"
          opacity={0.55}
        />
      ))}
      <rect x={24} y={44} width={38} height={28} rx={2} fill={GLASS} />
      <path d="M34 52h14v8a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="#fbf8f3" />
      <path d="M48 54a3.5 3.5 0 0 1 0 7" stroke="#fbf8f3" strokeWidth={2} fill="none" />
      <path d="M38 49q-2-3 0-5M43 49q-2-3 0-5" stroke="#fbf8f3" strokeWidth={1.5} fill="none" />
      <rect x={68} y={48} width={14} height={24} rx={7} fill="#7d6252" />
      <circle cx={102} cy={44} r={12} fill={LEAF} />
      <rect x={100} y={50} width={4} height={22} fill="#8c7a68" />
    </>
  );
}

function Brooklyn() {
  return (
    <>
      <rect x={20} y={26} width={64} height={46} fill="#c9a28a" />
      <rect x={17} y={22} width={70} height={6} rx={2} fill="#a98571" />
      {[0, 1, 2].map((index) => (
        <rect key={index} x={27 + index * 18} y={33} width={11} height={15} rx={1} fill="#efe6d8" />
      ))}
      <rect x={60} y={52} width={12} height={20} rx={6} fill="#7d6252" />
      <path d="M58 72v-4h-6v-4h-6v-4h-6v12z" fill="#b5917b" />
      <path d="M34 22v-8h12v8zM33 14l7-5 7 5zM36 22l-2 0M44 22h2" fill="#bfae98" />
      <path d="M92 40l20-6-10 26z" fill="#e6bd52" />
      <path d="M92 40l20-6" stroke="#d2a63e" strokeWidth={3} strokeLinecap="round" />
      <circle cx={102} cy={42} r={2.4} fill={RED} />
      <circle cx={104} cy={49} r={2} fill={RED} />
      <path d="M96 30v8" stroke={INK} strokeWidth={1.5} />
    </>
  );
}

function Boroughs() {
  return (
    <>
      <circle cx={96} cy={22} r={10} fill="#efd9a0" />
      <path d="M0 72V58h22V50h14v22zM70 72V54h18v-6h12v24z" fill="#ddd2c0" />
      <rect x={0} y={34} width={120} height={5} fill="#a39887" />
      {[8, 38, 68, 98].map((x) => (
        <path
          key={x}
          d={`M${x} 39v33M${x + 10} 39v33M${x} 44l10 10M${x + 10} 44l-10 10`}
          stroke="#a39887"
          strokeWidth={2}
        />
      ))}
      <rect x={14} y={20} width={44} height={14} rx={4} fill="#d6d2c8" />
      <rect x={60} y={20} width={44} height={14} rx={4} fill="#d6d2c8" />
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <rect
          key={index}
          x={18 + index * 15 + (index > 2 ? 1 : 0)}
          y={23}
          width={9}
          height={6}
          rx={1}
          fill="#fbf8f3"
        />
      ))}
      <circle cx={52} cy={30} r={2} fill={RED} />
    </>
  );
}

function NightOut() {
  return (
    <>
      <rect width={120} height={90} fill="#e7dfd2" />
      <path d="M100 12a9 9 0 1 0 8 13 7 7 0 0 1-8-13z" fill="#fbf8f3" />
      <rect x={20} y={20} width={74} height={52} fill="#d9c9b6" />
      <rect x={14} y={38} width={86} height={14} rx={2} fill={RED} />
      {Array.from({ length: 11 }, (_, index) => (
        <circle key={index} cx={19 + index * 7.6} cy={35} r={1.8} fill={LIGHT} />
      ))}
      {Array.from({ length: 11 }, (_, index) => (
        <circle key={index} cx={19 + index * 7.6} cy={55} r={1.8} fill={LIGHT} />
      ))}
      <rect x={30} y={42} width={54} height={6} rx={2} fill="#fbf8f3" opacity={0.7} />
      <rect x={42} y={58} width={30} height={14} fill="#7d6252" />
      <rect x={30} y={26} width={10} height={8} fill={LIGHT} />
      <rect x={74} y={26} width={10} height={8} fill="#e9dfcf" />
    </>
  );
}

function Museum() {
  return (
    <>
      <path d="M16 30L60 10l44 20z" fill="#e1d6c4" />
      <rect x={18} y={30} width={84} height={6} fill="#d6cab6" />
      {[0, 1, 2, 3, 4].map((index) => (
        <rect key={index} x={24 + index * 16} y={36} width={8} height={28} fill="#ece4d6" />
      ))}
      <rect x={14} y={64} width={92} height={4} fill="#d6cab6" />
      <rect x={10} y={68} width={100} height={4} fill="#cfc2ad" />
      <rect x={34} y={38} width={6} height={16} fill={ROSE} />
      <rect x={80} y={38} width={6} height={16} fill={RED} />
    </>
  );
}

function Street() {
  return (
    <>
      <rect x={10} y={30} width={40} height={42} fill="#e5dccd" />
      <rect x={52} y={18} width={30} height={54} fill="#ddd2c0" />
      <rect x={84} y={40} width={30} height={32} fill="#c9a28a" />
    </>
  );
}

function Skyline() {
  return (
    <>
      <path
        d="M8 72V40h16v32zM28 72V28h12v44zM44 72V46h14v26zM86 72V36h14v36zM102 72V50h12v22z"
        fill="#ddd2c0"
      />
      <path d="M62 72V22h18v50z" fill="#c9a28a" />
      <path d="M66 22v-8h10v8zM70 14V4h2v10z" fill="#a98571" />
      {[0, 1, 2, 3].map((row) => (
        <rect key={row} x={66} y={28 + row * 10} width={10} height={4} rx={1} fill="#efe6d8" />
      ))}
      <rect x={14} y={62} width={26} height={9} rx={3} fill={LIGHT} />
      <rect x={20} y={57} width={13} height={6} rx={2} fill={LIGHT} />
      <circle cx={20} cy={71} r={3} fill={INK} />
      <circle cx={34} cy={71} r={3} fill={INK} />
    </>
  );
}

const SCENES: Record<string, () => ReactNode> = {
  'new-york-city': Skyline,
  'coffee-crawl': Coffee,
  'brooklyn-eats': Brooklyn,
  'beyond-manhattan': Boroughs,
  'night-out': NightOut,
  museums: Museum,
};

export function PackCover({ slug, className }: { slug: string; className?: string }) {
  const Scene = SCENES[slug] ?? Street;
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true" className={className}>
      <rect width={120} height={90} fill={SKY} />
      <Scene />
      <rect y={72} width={120} height={18} fill={GROUND} />
      <rect y={72} width={120} height={2} fill="#d4cab8" />
    </svg>
  );
}
