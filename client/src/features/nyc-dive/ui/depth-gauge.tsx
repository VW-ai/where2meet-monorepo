'use client';

import { useEffect, useState } from 'react';

const BANDS = ['#d6edf2', '#a8d5e2', '#6fb3c9', '#3b84a1', '#1d5470'];
const DIVE_MS = 1800;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useDiveCount(target: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / DIVE_MS);
      setShown(Math.round(target * easeOut(progress)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

function ticks(max: number): number[] {
  const step = max <= 100 ? 20 : 100;
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, index) => index * step);
}

export function DepthGauge({ depth, max = 100 }: { depth: number | null; max?: number }) {
  const target = ((depth ?? 0) / max) * 100;
  const [sunk, setSunk] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSunk(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const top = sunk ? target : 0;

  return (
    <div aria-hidden="true" className="flex shrink-0 gap-1.5">
      <div className="relative h-[260px] w-[64px] overflow-hidden rounded-[18px] sm:h-[300px] sm:w-[72px]">
        <div className="flex h-full flex-col">
          {BANDS.map((color) => (
            <div key={color} className="flex-1" style={{ backgroundColor: color }} />
          ))}
        </div>
        <div
          className={`absolute inset-x-0 transition-[top] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none ${depth === null ? 'animate-[dive-bob_1.4s_ease-in-out_2] motion-reduce:animate-none' : ''}`}
          style={{ top: `${top}%`, transitionDuration: `${DIVE_MS}ms` }}
        >
          <div className="h-0.5 bg-white/80" />
          <div className="absolute left-1/2 top-0 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#16324a] shadow-[0_2px_8px_rgba(22,50,74,0.35)]" />
        </div>
      </div>
      <div className="relative h-[260px] w-8 text-[11px] tabular-nums text-[#5b6169] sm:h-[300px]">
        {ticks(max).map((tick) => (
          <span
            key={tick}
            className="absolute left-0 -translate-y-1/2"
            style={{ top: `${(tick / max) * 100}%` }}
          >
            {tick === 0 ? '0 m' : tick}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DepthReading({ depth }: { depth: number }) {
  const shown = useDiveCount(depth);
  return (
    <p
      aria-label={`${depth} meters deep`}
      className="font-bold leading-none tracking-[-2px] text-[#16324a]"
    >
      <span aria-hidden="true" className="text-[64px] tabular-nums sm:text-[80px]">
        {shown}
      </span>
      <span aria-hidden="true" className="ml-1 text-[28px] sm:text-[34px]">
        m
      </span>
    </p>
  );
}
