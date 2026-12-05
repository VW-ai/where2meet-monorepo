'use client';

import { useState } from 'react';
import type { MotionValue } from 'motion/react';
import type { Lane } from '../walk-map';
import { createTableStage } from './table';
import { useStageCanvas } from './use-stage-canvas';

function fontsOf(node: HTMLElement) {
  const style = getComputedStyle(node);
  return {
    hand: style.getPropertyValue('--font-nyc-hand').trim() || 'cursive',
    rounded: style.getPropertyValue('--font-nyc-rounded').trim() || 'sans-serif',
    body: style.fontFamily || 'sans-serif',
  };
}

export default function TableCanvas({
  lanes,
  clock,
  onShown,
  onLost,
}: {
  lanes: readonly Lane[];
  clock: MotionValue<number>;
  onShown: () => void;
  onLost: () => void;
}) {
  const [ready, setReady] = useState(false);
  const canvas = useStageCanvas(
    (node, events) => createTableStage(node, lanes, clock, fontsOf(node), events),
    () => setReady(true),
    onLost
  );

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full transition-opacity duration-300 ease-out"
      style={{ opacity: ready ? 1 : 0 }}
      onTransitionEnd={() => {
        if (ready) onShown();
      }}
    />
  );
}
