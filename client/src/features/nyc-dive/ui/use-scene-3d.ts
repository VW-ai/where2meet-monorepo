'use client';

import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

let webgl: boolean | null = null;

function hasWebGL2(): boolean {
  if (webgl === null) {
    const context = document.createElement('canvas').getContext('webgl2');
    webgl = context !== null;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return webgl;
}

export function useScene3d(): [boolean, () => void] {
  const reduce = useReducedMotion() ?? true;
  const [capable, setCapable] = useState(false);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    setCapable(hasWebGL2());
  }, []);

  const fallBack = useCallback(() => setLost(true), []);
  return [capable && !reduce && !lost, fallBack];
}
