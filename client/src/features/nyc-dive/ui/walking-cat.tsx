'use client';

import { useEffect, useRef } from 'react';
import { motion, useAnimate, useTransform, useVelocity, type MotionValue } from 'motion/react';
import { LOGO_OUTLINE, LOGO_PATH } from './cat-logo-path';
import type { CatPose } from './cat-pose';
import { prefersReducedMotion } from './choreography';
import { WORLD_W } from './street';

const FUR = '#1f2125';
const STRIDE = 70;
const HEAD = 'translate(46 3) scale(0.046) translate(0 92)';
const IDLE_ROUNDS = 2;
const REST_MS = 1600;
const IDLE_GAP_MS = 3400;
const CAT_H = 80;

const pivot = (x: string, y: string) =>
  ({ transformBox: 'fill-box', transformOrigin: `${x} ${y}` }) as const;

function Leg({ x, swing }: { x: number; swing: MotionValue<number> }) {
  return (
    <motion.rect
      x={x}
      y={54}
      width={7}
      height={22}
      rx={3.5}
      fill={FUR}
      style={{ rotate: swing, ...pivot('50%', '10%') }}
    />
  );
}

export function WalkingCat({
  pose,
  idleKey,
  className,
}: {
  pose: CatPose;
  idleKey: string | null;
  className?: string;
}) {
  const { x } = pose;
  const [scope, animate] = useAnimate<SVGSVGElement>();
  const lift = useTransform(pose.lift, (value) => -value * CAT_H);
  const dip = useTransform(pose.dip, (value) => value * CAT_H);
  const phase = useTransform(x, (value) => (value * WORLD_W * Math.PI) / STRIDE);
  const legA = useTransform(phase, (p) => Math.sin(p) * 26);
  const legB = useTransform(phase, (p) => -Math.sin(p) * 26);
  const bob = useTransform(phase, (p) => -Math.abs(Math.sin(p)) * 3);
  const sway = useTransform(phase, (p) => Math.sin(p * 0.5) * 14);
  const velocity = useVelocity(x);
  const facing = useRef(1);
  const flip = useTransform(velocity, (v) => {
    if (Math.abs(v) > 0.01) facing.current = v < 0 ? -1 : 1;
    return facing.current;
  });

  useEffect(() => {
    if (idleKey === null || prefersReducedMotion()) return;
    let rounds = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let playing: { stop: () => void }[] = [];
    const halt = () => {
      if (playing.length === 0) return;
      playing.forEach((control) => control.stop());
      playing = [];
      if (!scope.current) return;
      animate('[data-lid]', { scaleY: 0 }, { duration: 0 });
      animate('[data-tail]', { rotate: 0 }, { duration: 0 });
    };
    const play = () => {
      if (rounds >= IDLE_ROUNDS || !scope.current) return;
      rounds += 1;
      playing = [
        animate('[data-lid]', { scaleY: [0, 1, 0] }, { duration: 0.22 }),
        animate(
          '[data-tail]',
          { rotate: [0, 22, -8, 0] },
          { duration: 0.6, ease: 'easeInOut', delay: 1.1 }
        ),
      ];
      timer = setTimeout(play, IDLE_GAP_MS);
    };
    const rest = () => {
      halt();
      clearTimeout(timer);
      timer = setTimeout(play, REST_MS);
    };
    const unsubscribe = x.on('change', rest);
    rest();
    return () => {
      unsubscribe();
      clearTimeout(timer);
      halt();
    };
  }, [idleKey, animate, scope, x]);

  return (
    <motion.div className={className} style={{ scaleX: flip }}>
      <motion.svg
        ref={scope}
        viewBox="0 0 100 80"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
        style={{ y: bob }}
      >
        <motion.g style={{ y: lift, scaleY: pose.squash, ...pivot('50%', '100%') }}>
          <motion.g style={{ rotate: sway, ...pivot('100%', '100%') }}>
            <path
              data-tail
              d="M18 50C6 48 2 36 6 24C8 18 12 16 14 19"
              stroke={FUR}
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
              style={pivot('100%', '100%')}
            />
          </motion.g>
          <Leg x={18} swing={legB} />
          <Leg x={54} swing={legA} />
          <ellipse cx={40} cy={52} rx={27} ry={13} fill={FUR} />
          <Leg x={26} swing={legA} />
          <Leg x={62} swing={legB} />
          <motion.g style={{ rotate: pose.nod, y: dip, ...pivot('35%', '85%') }}>
            <g transform={HEAD}>
              <path d={LOGO_OUTLINE} fill="#fff" />
              <path d={LOGO_PATH} fill={FUR} fillRule="evenodd" />
              <ellipse
                data-lid
                cx={258}
                cy={560}
                rx={150}
                ry={140}
                fill={FUR}
                style={{ transform: 'scaleY(0)', ...pivot('50%', '0%') }}
              />
              <ellipse
                data-lid
                cx={770}
                cy={560}
                rx={150}
                ry={140}
                fill={FUR}
                style={{ transform: 'scaleY(0)', ...pivot('50%', '0%') }}
              />
            </g>
          </motion.g>
        </motion.g>
      </motion.svg>
    </motion.div>
  );
}
