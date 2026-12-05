'use client';

import { useEffect, useRef, type RefObject } from 'react';

export interface Stage {
  resize: (width: number, height: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

export interface StageEvents {
  onFirstFrame: () => void;
  onLost: () => void;
}

export function useStageCanvas(
  create: (canvas: HTMLCanvasElement, events: StageEvents) => Stage,
  onFirstFrame: () => void,
  onLost: () => void
): RefObject<HTMLCanvasElement | null> {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ create, onFirstFrame, onLost });
  latest.current = { create, onFirstFrame, onLost };

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let stage: Stage;
    try {
      stage = latest.current.create(node, {
        onFirstFrame: () => latest.current.onFirstFrame(),
        onLost: () => latest.current.onLost(),
      });
    } catch (error) {
      console.error('[nyc-dive] 3D scene did not start:', error);
      latest.current.onLost();
      return;
    }
    const resize = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) stage.resize(width, height);
    });
    resize.observe(node);
    const onScreen = new IntersectionObserver(([entry]) => {
      if (entry) stage.setVisible(entry.isIntersecting);
    });
    onScreen.observe(node);
    return () => {
      resize.disconnect();
      onScreen.disconnect();
      stage.dispose();
    };
  }, []);

  return canvas;
}

/** The page's fonts, for text drawn into a 3D scene. */
export function fontsOf(node: HTMLElement) {
  const style = getComputedStyle(node);
  return {
    hand: style.getPropertyValue('--font-nyc-hand').trim() || 'cursive',
    rounded: style.getPropertyValue('--font-nyc-rounded').trim() || 'sans-serif',
    body: style.fontFamily || 'sans-serif',
  };
}
