'use client';

import { useEffect, useState, type RefObject } from 'react';
import type { AnimationPlaybackControlsWithThen, AnimationSequence } from 'motion/react';

const CLICK_BLOCK_AFTER_SKIP_MS = 400;

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useChoreography(
  scope: RefObject<HTMLElement | null>,
  play: (sequence: AnimationSequence) => AnimationPlaybackControlsWithThen,
  sequence: () => AnimationSequence,
  key: string
): boolean {
  const [settled, setSettled] = useState<string | null>(null);

  useEffect(() => {
    const controls = play(sequence());
    let done = false;
    let skippedAt = -Infinity;
    void controls.then(() => {
      done = true;
      setSettled(key);
    });
    if (prefersReducedMotion()) controls.complete();

    const skip = () => {
      if (done) return;
      skippedAt = performance.now();
      controls.complete();
    };
    const blockClickAfterSkip = (event: Event) => {
      if (performance.now() - skippedAt > CLICK_BLOCK_AFTER_SKIP_MS) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const root = scope.current;
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    root?.addEventListener('click', blockClickAfterSkip, true);
    return () => {
      if (!done) controls.stop();
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      root?.removeEventListener('click', blockClickAfterSkip, true);
    };
  }, [key]);

  return settled === key;
}
