'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import catLogo from '@/components/cat/logo.svg';
import { Paw } from './paw';
import { prefersReducedMotion } from './choreography';
import { EASE_PAN, MISS_SPOT, onMap, PAN_SECONDS, PARALLAX, START, type Print } from './street';

export interface Trail {
  segment: number;
  color: string;
  prints: Print[];
  stamp: number | null;
  live: boolean;
}

const STEPS_PER_STRIP = 11;

function Streets({ index }: { index: number }) {
  const shift = ((index * 37) % 21) - 10;
  const bend = 26 + ((index * 13) % 18);
  return (
    <svg
      viewBox="0 0 400 96"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    >
      <rect width="400" height="96" fill="#efe9df" />
      <rect width="76" height="96" fill="#e6dfd2" />
      <g stroke="#fff" fill="none">
        <path d="M40 0V96" strokeWidth="16" />
        <path d={`M${122 + shift} 0V96`} strokeWidth="9" />
        <path d={`M${200 - shift} 0V96`} strokeWidth="7" />
        <path d={`M${268 + shift} 12V84`} strokeWidth="5" />
        <path d={`M${326 - shift / 2} 24V72`} strokeWidth="3.5" />
        <path d="M0 48H240" strokeWidth="16" />
        <path
          d={`M236 48C286 48 296 ${bend} 336 ${bend + 4}S386 60 400 52`}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <path d="M372 4V92" stroke="#cbbfa9" strokeWidth="1.5" strokeDasharray="4 5" />
    </svg>
  );
}

function PrintMark({ print, color }: { print: Print; color: string }) {
  return (
    <span
      className="absolute top-1/2 -ml-[7px] -mt-[7px] h-[14px] w-[14px]"
      style={{ left: `${onMap(print.spot) * 100}%`, translate: `0 ${print.side * 9}px` }}
    >
      <Paw color={color} className="h-full w-full rotate-90" />
    </span>
  );
}

function LivePrint({
  print,
  color,
  catX,
}: {
  print: Print;
  color: string;
  catX: MotionValue<number>;
}) {
  const opacity = useTransform(catX, [print.showAt, print.showAt + 0.015], [0, 0.9]);
  const scale = useTransform(catX, [print.showAt, print.showAt + 0.03], [1.7, 1]);
  return (
    <motion.span
      className="absolute top-1/2 -ml-[7px] -mt-[7px] h-[14px] w-[14px]"
      style={{ left: `${onMap(print.spot) * 100}%`, y: print.side * 9, opacity, scale }}
    >
      <Paw color={color} className="h-full w-full rotate-90" />
    </motion.span>
  );
}

function TrailMarks({ trail, catX }: { trail: Trail; catX: MotionValue<number> }) {
  return (
    <>
      {trail.prints.map((print) =>
        trail.live ? (
          <LivePrint key={print.spot} print={print} color={trail.color} catX={catX} />
        ) : (
          <span key={print.spot} className="opacity-90">
            <PrintMark print={print} color={trail.color} />
          </span>
        )
      )}
      {trail.stamp !== null && (
        <span
          data-stamp={trail.live ? '' : undefined}
          className="absolute top-1/2 -ml-[8px] -mt-[8px] h-4 w-4"
          style={{ left: `${onMap(trail.stamp) * 100}%`, opacity: trail.live ? 0 : 0.9 }}
        >
          <Paw color={trail.color} className="h-full w-full rotate-90" />
        </span>
      )}
    </>
  );
}

export function StreetStrip({
  segments,
  segment,
  catX,
  trails,
  sniffing,
}: {
  segments: number;
  segment: number;
  catX: MotionValue<number>;
  trails: readonly Trail[];
  sniffing: boolean;
}) {
  const pan = useMotionValue(segment);
  const shown = useRef(segment);
  useEffect(() => {
    if (shown.current === segment) return;
    shown.current = segment;
    const duration = prefersReducedMotion() ? 0 : PAN_SECONDS;
    animate(pan, segment, { duration, ease: EASE_PAN });
    animate(catX, START, { duration, ease: EASE_PAN });
  }, [segment, pan, catX]);

  const trackX = useTransform(() => `${-pan.get() * 100 - (catX.get() - START) * PARALLAX * 100}%`);
  const catLeft = useTransform(catX, (x) => `${x * 100}%`);
  const phase = useTransform(catX, (x) => (x - START) * STEPS_PER_STRIP * Math.PI);
  const bobY = useTransform(phase, (p) => -Math.abs(Math.sin(p)) * 3.5);
  const bobTilt = useTransform(phase, (p) => Math.sin(p) * 5);

  return (
    <div
      data-strip
      aria-hidden="true"
      className="relative h-[108px] overflow-hidden rounded-[22px] bg-[#efe9df]"
    >
      <motion.div className="absolute inset-0 flex" style={{ x: trackX }}>
        {Array.from({ length: segments }, (_, index) => (
          <div key={index} className="relative h-full w-full shrink-0">
            <Streets index={index} />
            {trails
              .filter((trail) => trail.segment === index)
              .map((trail) => (
                <TrailMarks key={trail.segment} trail={trail} catX={catX} />
              ))}
          </div>
        ))}
      </motion.div>
      <span className="absolute bottom-2 left-3 text-[12px] font-semibold text-[#6b6457]">
        Where everyone goes
      </span>
      <span className="absolute bottom-2 right-3 text-[12px] font-semibold text-[#6b6457]">
        Off the map
      </span>
      {sniffing && (
        <span
          className="absolute top-1/2 h-0 w-0"
          style={{ left: `calc(${MISS_SPOT * 100}% + 18px)` }}
        >
          {[0, 1, 2].map((puff) => (
            <span
              key={puff}
              data-puff
              className="absolute h-3.5 w-3.5 rounded-full bg-[#c9bba3]"
              style={{ left: puff * 7, top: -16 - puff * 5, opacity: 0 }}
            />
          ))}
        </span>
      )}
      <motion.div className="pointer-events-none absolute inset-0" style={{ x: catLeft }}>
        <motion.span
          className="absolute left-0 top-1/2 -ml-5 -mt-5 block h-10 w-10"
          style={{ y: bobY, rotate: bobTilt }}
        >
          <span
            data-cat-head
            className="grid h-10 w-10 origin-bottom place-items-center rounded-full bg-white shadow-[0_3px_10px_rgba(23,37,45,0.22)]"
          >
            <Image src={catLogo} alt="" width={29} height={29} className="h-[29px] w-[29px]" />
          </span>
        </motion.span>
      </motion.div>
    </div>
  );
}
