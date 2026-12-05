'use client';

import { useEffect, useRef } from 'react';
import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { Paw } from './paw';
import { prefersReducedMotion } from './choreography';
import {
  FAR_FACTOR,
  HOME_SECONDS,
  MISS_SPOT,
  START,
  WORLD_H,
  WORLD_W,
  EASE_PAN,
  type Print,
} from './street';
import { FarLayer, MidLayer, NearLayer } from './street-scene';
import { WalkingCat } from './walking-cat';

export interface Trail {
  color: string;
  prints: Print[];
  stamp: number | null;
}

export interface Mark {
  key: string;
  spot: number;
  color: string;
}

const FEET_Y = 262;
const CAT_W = 80;
const CAT_H = 64;
const LEAD = 0.4;
const pct = (value: number) => `${value * 100}%`;
const PRINT_SIZE = pct(13 / WORLD_W);

function printTop(side: number) {
  return pct((FEET_Y - 6 + side * 5) / WORLD_H);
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
  const opacity = useTransform(catX, [print.showAt, print.showAt + 0.006], [0, 0.85]);
  const scale = useTransform(catX, [print.showAt, print.showAt + 0.012], [1.7, 1]);
  return (
    <motion.span
      className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
      style={{
        left: pct(print.spot),
        top: printTop(print.side),
        width: PRINT_SIZE,
        opacity,
        scale,
      }}
    >
      <Paw color={color} className="h-full w-full rotate-90" />
    </motion.span>
  );
}

function StampMark({
  spot,
  color,
  live,
  top,
}: {
  spot: number;
  color: string;
  live: boolean;
  top: string;
}) {
  return (
    <span
      data-stamp={live ? '' : undefined}
      className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
      style={{ left: pct(spot), top, width: pct(16 / WORLD_W), opacity: live ? 0 : 0.85 }}
    >
      <Paw color={color} className="h-full w-full rotate-90" />
    </span>
  );
}

export function StreetStrip({
  home,
  catX,
  trail,
  marks,
  sniffing,
  idleKey,
}: {
  home: number;
  catX: MotionValue<number>;
  trail: Trail | null;
  marks: readonly Mark[];
  sniffing: boolean;
  idleKey: string | null;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const view = useMotionValue(WORLD_W);
  const shown = useRef(home);

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (height > 0) view.set((width / height) * WORLD_H);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [view]);

  useEffect(() => {
    if (shown.current === home) return;
    shown.current = home;
    const duration = prefersReducedMotion() ? 0 : HOME_SECONDS;
    animate(catX, START, { duration, ease: EASE_PAN });
  }, [home, catX]);

  const cam = useTransform(() => {
    const visible = view.get();
    const wanted = catX.get() * WORLD_W - visible * LEAD;
    return Math.min(Math.max(wanted, 0), Math.max(0, WORLD_W - visible));
  });
  const midX = useTransform(cam, (value) => pct(-value / WORLD_W));
  const farX = useTransform(cam, (value) => pct((-value * FAR_FACTOR) / WORLD_W));
  const catLeft = useTransform(catX, pct);
  const layer = 'absolute left-0 top-0 h-full';

  return (
    <div
      ref={frame}
      data-strip
      aria-hidden="true"
      className="relative h-[min(300px,34svh)] min-h-[220px] overflow-hidden bg-[#f3ede3] sm:h-[360px] min-[1441px]:rounded-[28px]"
      style={{ width: 'min(100vw, 1440px)', marginLeft: 'calc(50% - min(50vw, 720px))' }}
    >
      <motion.div className={`${layer} aspect-[5/1]`} style={{ x: farX }}>
        <FarLayer />
      </motion.div>
      <motion.div className={`${layer} aspect-[5/1]`} style={{ x: midX }}>
        <MidLayer />
        {marks.map((mark) => (
          <StampMark
            key={mark.key}
            spot={mark.spot}
            color={mark.color}
            live={false}
            top={pct(266 / WORLD_H)}
          />
        ))}
        {trail?.prints.map((print) => (
          <LivePrint key={print.spot} print={print} color={trail.color} catX={catX} />
        ))}
        {trail?.stamp != null && (
          <StampMark spot={trail.stamp} color={trail.color} live top={printTop(0)} />
        )}
        {sniffing && (
          <span
            className="absolute h-0 w-0"
            style={{ left: pct(MISS_SPOT + 40 / WORLD_W), top: pct(222 / WORLD_H) }}
          >
            {[0, 1, 2].map((puff) => (
              <span
                key={puff}
                data-puff
                className="absolute h-2.5 w-2.5 rounded-full bg-[#c9bba3] sm:h-3 sm:w-3"
                style={{ left: puff * 6, top: -puff * 5, opacity: 0 }}
              />
            ))}
          </span>
        )}
        <motion.div
          className="absolute"
          style={{
            left: catLeft,
            top: pct((FEET_Y - CAT_H * 0.96) / WORLD_H),
            width: pct(CAT_W / WORLD_W),
            height: pct(CAT_H / WORLD_H),
            marginLeft: pct(-CAT_W / 2 / WORLD_W),
          }}
        >
          <WalkingCat x={catX} idleKey={idleKey} className="h-full w-full" />
        </motion.div>
      </motion.div>
      <motion.div className={`${layer} aspect-[6/1]`} style={{ x: midX }}>
        <NearLayer />
      </motion.div>
      <span className="absolute bottom-0.5 left-4 text-[12px] font-semibold text-[#6b6457] sm:bottom-1.5">
        Where everyone goes
      </span>
      <span className="absolute bottom-0.5 right-4 text-[12px] font-semibold text-[#6b6457] sm:bottom-1.5">
        Off the map
      </span>
    </div>
  );
}
