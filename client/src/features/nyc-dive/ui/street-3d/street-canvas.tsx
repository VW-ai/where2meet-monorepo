'use client';

import { useEffect, useRef, useState } from 'react';
import type { CatPose } from '../cat-pose';
import type { Mark, Trail } from '../street-strip';
import { createStreetStage, type StreetStage } from './stage';
import { useStageCanvas } from './use-stage-canvas';

export default function StreetCanvas({
  pose,
  trail,
  marks,
  sniffing,
  idleKey,
  onShown,
  onLost,
}: {
  pose: CatPose;
  trail: Trail | null;
  marks: readonly Mark[];
  sniffing: boolean;
  idleKey: string | null;
  onShown: () => void;
  onLost: () => void;
}) {
  const stage = useRef<StreetStage | null>(null);
  const [ready, setReady] = useState(false);
  const canvas = useStageCanvas(
    (node, events) => {
      const created = createStreetStage(node, pose, events);
      stage.current = created;
      return created;
    },
    () => setReady(true),
    onLost
  );

  useEffect(() => {
    stage.current?.setScene({ trail, marks, sniffing, idleKey });
  }, [trail, marks, sniffing, idleKey]);

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full transition-opacity duration-300 ease-out"
        style={{ opacity: ready ? 1 : 0 }}
        onTransitionEnd={() => {
          if (ready) onShown();
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-[#f3ede3] from-35% to-transparent transition-opacity duration-300"
        style={{ opacity: ready ? 0.92 : 0 }}
      />
    </>
  );
}
