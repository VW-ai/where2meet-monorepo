import { useEffect, useRef } from 'react';

const EASE = 0.18;
const SETTLED = 0.0005;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** How far a section taller than the screen has scrolled past: 0 at its top, 1 at its end. */
export function pinnedProgress(top: number, height: number, screen: number): number {
  return height > screen ? clamp(-top / (height - screen)) : 0;
}

/** How far an element has risen into view: 0 entering at the bottom, 1 once it is centered. */
export function risingProgress(top: number, height: number, screen: number): number {
  return clamp((screen - top) / ((screen + height) / 2));
}

/**
 * Writes the element's scroll progress to its `--p` and `data-scene` (0, 1 or 2), so CSS can
 * animate from it without rendering React. With reduced motion it jumps between the scenes.
 */
export function useScrollProgress<T extends HTMLElement>(
  measure: (top: number, height: number, screen: number) => number
) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let shown: number | null = null;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const { top, height } = element.getBoundingClientRect();
      const target = measure(top, height, window.innerHeight);
      const scene = target < 0.15 ? 0 : target < 0.6 ? 1 : 2;
      if (still.matches) {
        shown = scene / 2;
      } else if (shown === null || Math.abs(target - shown) < SETTLED) {
        shown = target;
      } else {
        shown += (target - shown) * EASE;
        frame = requestAnimationFrame(draw);
      }
      element.style.setProperty('--p', shown.toFixed(4));
      element.dataset.scene = String(scene);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [measure]);
  return ref;
}
