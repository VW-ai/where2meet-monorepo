'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { Paw } from './paw';
import { puffAt, PUFFS, type CatPose } from './cat-pose';
import { prefersReducedMotion } from './choreography';
import { useScene3d } from './use-scene-3d';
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
import { WorldLayer } from './world-scene';
import type { GlobePin } from './globe';

const Street3d = dynamic(() => import('./street-3d/street-canvas'), { ssr: false });
const Globe3d = dynamic(() => import('./street-3d/globe-canvas'), { ssr: false });

export interface Trail {
  color: string;
  prints: Print[];
  stamp: number | null;
}

export interface Mark {
  key: string;
  lane: number;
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

function StampMark({ spot, color, top }: { spot: number; color: string; top: string }) {
  return (
    <span
      className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
      style={{ left: pct(spot), top, width: pct(16 / WORLD_W), opacity: 0.85 }}
    >
      <Paw color={color} className="h-full w-full rotate-90" />
    </span>
  );
}

function LiveStamp({
  spot,
  color,
  stamp,
}: {
  spot: number;
  color: string;
  stamp: MotionValue<number>;
}) {
  const opacity = useTransform(stamp, (value) => Math.max(0, value) * 0.9);
  const scale = useTransform(stamp, (value) => 1.9 - 0.9 * value);
  return (
    <motion.span
      className="absolute aspect-square -translate-x-1/2 -translate-y-1/2"
      style={{ left: pct(spot), top: printTop(0), width: pct(16 / WORLD_W), opacity, scale }}
    >
      <Paw color={color} className="h-full w-full rotate-90" />
    </motion.span>
  );
}

function Puff({ index, sniff }: { index: number; sniff: MotionValue<number> }) {
  const t = useTransform(sniff, (value) => 1 - (1 - puffAt(value, index)) ** 2);
  const opacity = useTransform(t, [0, 0.5, 1], [0, 0.7, 0]);
  const scale = useTransform(t, [0, 1], [0.4, 1.6]);
  const x = useTransform(t, [0, 1], [0, 8]);
  const y = useTransform(t, [0, 1], [0, -10]);
  return (
    <motion.span
      className="absolute h-2.5 w-2.5 rounded-full bg-[#c9bba3] sm:h-3 sm:w-3"
      style={{ left: index * 6, top: -index * 5, opacity, scale, x, y }}
    />
  );
}

/** The walk's hero: the NYC street, or the globe for a round anywhere else. */
export function StreetStrip({
  world,
  home,
  bearings,
  pins,
  pose,
  trail,
  marks,
  sniffing,
  idleKey,
}: {
  world: boolean;
  home: number;
  bearings: readonly number[];
  pins: readonly GlobePin[];
  pose: CatPose;
  trail: Trail | null;
  marks: readonly Mark[];
  sniffing: boolean;
  idleKey: string | null;
}) {
  const catX = pose.x;
  const frame = useRef<HTMLDivElement>(null);
  const [scene3d, fallBack] = useScene3d();
  const [shownKind, setShownKind] = useState<'world' | 'street' | null>(null);
  const kind = world ? 'world' : 'street';
  const shown3d = shownKind === kind;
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
  const layer = `absolute left-0 top-0 h-full ${shown3d ? 'invisible' : ''}`;

  return (
    <div
      ref={frame}
      data-strip
      aria-hidden="true"
      className="relative h-[min(300px,34svh)] min-h-[220px] overflow-hidden bg-[#f3ede3] sm:h-[360px] min-[1441px]:rounded-[28px]"
      style={{ width: 'min(100vw, 1440px)', marginLeft: 'calc(50% - min(50vw, 720px))' }}
    >
      {!world && (
        <motion.div className={`${layer} aspect-[5/1]`} style={{ x: farX }}>
          <FarLayer />
        </motion.div>
      )}
      <motion.div className={`${layer} aspect-[5/1]`} style={{ x: midX }}>
        {world ? <WorldLayer /> : <MidLayer />}
        {marks.map((mark) => (
          <StampMark key={mark.key} spot={mark.spot} color={mark.color} top={pct(266 / WORLD_H)} />
        ))}
        {trail?.prints.map((print) => (
          <LivePrint key={print.spot} print={print} color={trail.color} catX={catX} />
        ))}
        {trail?.stamp != null && (
          <LiveStamp spot={trail.stamp} color={trail.color} stamp={pose.stamp} />
        )}
        {sniffing && (
          <span
            className="absolute h-0 w-0"
            style={{ left: pct(MISS_SPOT + 40 / WORLD_W), top: pct(222 / WORLD_H) }}
          >
            {Array.from({ length: PUFFS }, (_, index) => (
              <Puff key={index} index={index} sniff={pose.sniff} />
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
          <WalkingCat pose={pose} idleKey={idleKey} className="h-full w-full" />
        </motion.div>
      </motion.div>
      {!world && (
        <motion.div className={`${layer} aspect-[6/1]`} style={{ x: midX }}>
          <NearLayer />
        </motion.div>
      )}
      {scene3d && world && (
        <Globe3d
          key="globe"
          pose={pose}
          trail={trail}
          marks={marks}
          sniffing={sniffing}
          idleKey={idleKey}
          lane={home}
          bearings={bearings}
          pins={pins}
          onShown={() => setShownKind(kind)}
          onLost={() => {
            setShownKind(null);
            fallBack();
          }}
        />
      )}
      {scene3d && !world && (
        <Street3d
          key="street"
          pose={pose}
          trail={trail}
          marks={marks}
          sniffing={sniffing}
          idleKey={idleKey}
          onShown={() => setShownKind(kind)}
          onLost={() => {
            setShownKind(null);
            fallBack();
          }}
        />
      )}
      <span className="absolute bottom-0.5 left-4 text-[12px] font-semibold text-[#6b6457] sm:bottom-1.5">
        Where everyone goes
      </span>
      <span className="absolute bottom-0.5 right-4 text-[12px] font-semibold text-[#6b6457] sm:bottom-1.5">
        Off the map
      </span>
    </div>
  );
}
