'use client';

import { useMotionValue, type MotionValue } from 'motion/react';
import { START } from './street';

export interface CatPose {
  x: MotionValue<number>;
  lift: MotionValue<number>;
  squash: MotionValue<number>;
  nod: MotionValue<number>;
  dip: MotionValue<number>;
  sniff: MotionValue<number>;
  stamp: MotionValue<number>;
}

export function useCatPose(): CatPose {
  return {
    x: useMotionValue(START),
    lift: useMotionValue(0),
    squash: useMotionValue(1),
    nod: useMotionValue(0),
    dip: useMotionValue(0),
    sniff: useMotionValue(0),
    stamp: useMotionValue(0),
  };
}

export function restPose(pose: CatPose) {
  pose.lift.jump(0);
  pose.squash.jump(1);
  pose.nod.jump(0);
  pose.dip.jump(0);
  pose.sniff.jump(0);
  pose.stamp.jump(0);
}

export const PUFFS = 3;
const PUFF_GAP = 0.12;
const PUFF_SECONDS = 0.8;
export const SNIFF_SECONDS = PUFF_SECONDS + PUFF_GAP * (PUFFS - 1);

export function puffAt(sniff: number, index: number): number {
  const t = (sniff * SNIFF_SECONDS - index * PUFF_GAP) / PUFF_SECONDS;
  return Math.min(1, Math.max(0, t));
}
