'use client';

import { useEffect, useRef } from 'react';

/** The two holiday looks of the home page. */
export type Look = 'snow' | 'night';

export function SantaHat() {
  return (
    <svg className="xmas-hat" viewBox="0 0 34 28" aria-hidden="true">
      <path d="M5 21C7 9 17 1 28 7c2 1 2 3 1 5-2-1-4-1-5 0 2 3 3 6 3 9Z" fill="#d7263d" />
      <path d="M24 12c2 3 3 6 3 9h-5c1-4 1-7 2-9Z" fill="#b01c31" />
      <rect x="2" y="18.500" width="28" height="7.500" rx="3.700" fill="#fff" />
      <circle cx="29.500" cy="12" r="3.800" fill="#fff" />
    </svg>
  );
}

const BULBS: readonly [number, number, number][] = [
  [94, 78, 0],
  [112, 92, 1],
  [80, 101, 2],
  [102, 118, 0],
  [126, 122, 2],
  [70, 138, 1],
  [92, 146, 2],
  [118, 152, 1],
  [140, 160, 0],
  [58, 178, 0],
  [82, 186, 1],
  [108, 190, 0],
  [134, 194, 2],
  [154, 200, 1],
];
const BULB_COLORS = ['#ffcf4a', '#ff6262', '#8fd8ff'];

/** The meeting spot. It grows as the friends' lights reach it, and lights up when they arrive. */
export function ChristmasTree({ x, y }: { x: number; y: number }) {
  return (
    <svg
      className="xmas-tree"
      viewBox="0 0 200 240"
      aria-hidden="true"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      <ellipse cx="100" cy="230" rx="82" ry="9" fill="#0b2a24" opacity=".22" />
      <path d="M89 205h22v26H89Z" fill="#6b3b22" />
      <path
        d="M100 112 176 206c-13 9-26 9-38 0-13 9-25 9-38 0-13 9-25 9-38 0-12 9-25 9-38 0Z"
        fill="#17694b"
      />
      <path
        d="M100 72 158 156c-10 8-20 8-29 0-10 8-19 8-29 0-10 8-19 8-29 0-9 8-19 8-29 0Z"
        fill="#1f8059"
      />
      <path d="M100 34 138 104c-9 7-17 7-25 0-9 7-17 7-26 0-8 7-16 7-25 0Z" fill="#2a9a6c" />
      <path
        d="M78 86c16 7 34 2 45-9M60 140c26 12 60 4 79-15M40 192c38 14 88 4 117-20"
        stroke="#ffe3a0"
        strokeWidth="1.600"
        fill="none"
      />
      {BULBS.map(([cx, cy, color]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4.200" fill={BULB_COLORS[color]} />
      ))}
      <g className="xmas-star">
        <circle cx="100" cy="28" r="26" fill="#ffdf85" opacity=".35" />
        <path
          d="m100 6 6.300 14.200 15.400 1.500-11.600 10.200 3.400 15.200L100 39.200l-13.500 7.900 3.400-15.200-11.600-10.200 15.400-1.500Z"
          fill="#ffcf4a"
        />
      </g>
    </svg>
  );
}

/** The edge of the snow under the story. The page below it stays white. */
export function SnowBank() {
  return (
    <svg className="xmas-bank" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 46C160 4 330 20 520 44s330 34 520 6 290-34 400 0v42H0Z" />
    </svg>
  );
}

/** Light snow over the hero. Off screen or with reduced motion it doesn't run. */
export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let flakes: { x: number; y: number; r: number; v: number; phase: number }[] = [];

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      flakes = Array.from({ length: Math.min(90, Math.round((width * height) / 15000)) }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1 + depth * 2.4,
          v: 14 + depth * 26,
          phase: Math.random() * 6.3,
        };
      });
      paint(0);
    };
    const paint = (seconds: number) => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = getComputedStyle(canvas).color;
      for (const flake of flakes) {
        flake.y += flake.v * seconds;
        flake.phase += seconds * 0.6;
        if (flake.y > height + 6) {
          flake.y = -6;
          flake.x = Math.random() * width;
        }
        context.globalAlpha = 0.35 + flake.r * 0.18;
        context.beginPath();
        context.arc(flake.x + Math.sin(flake.phase) * 12, flake.y, flake.r, 0, 6.3);
        context.fill();
      }
    };
    const tick = (now: number) => {
      paint(Math.min(0.05, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    });
    seen.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      seen.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="xmas-snow" aria-hidden="true" />;
}
