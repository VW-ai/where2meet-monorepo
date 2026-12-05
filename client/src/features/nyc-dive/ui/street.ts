import { ROUND_MAX_BLOCKS } from '../model/dive';

export const WORLD_W = 1600;
export const WORLD_H = 320;
export const NEAR_FACTOR = 1.2;
export const FAR_FACTOR = 0.45;

export const START = 0.08;
const SPAN = 0.82;
export const MISS_SPOT = START + 0.07;
const PRINT_STEP = 0.022;
const PRINT_LAG = 0.03;
export const FIRST_PRINT = START + 0.03;
export const STAMP_SPOT = START + 0.04;

export const spotOf = (blocks: number) => START + (SPAN * blocks) / ROUND_MAX_BLOCKS;

export interface Print {
  spot: number;
  showAt: number;
  side: 1 | -1;
}

export function trailTo(end: number): Print[] {
  const prints: Print[] = [];
  for (let spot = FIRST_PRINT; spot + PRINT_LAG <= end; spot += PRINT_STEP) {
    prints.push({ spot, showAt: spot + PRINT_LAG, side: prints.length % 2 === 0 ? 1 : -1 });
  }
  return prints;
}

export const walkSeconds = (blocks: number) => 0.6 + (1.5 * blocks) / ROUND_MAX_BLOCKS;

export const EASE_WALK = [0.42, 0, 0.18, 1] as const;
export const EASE_STOP = [0.2, 0.6, 0.3, 1] as const;
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_BACK = [0.34, 1.56, 0.64, 1] as const;
export const EASE_PAN = [0.45, 0, 0.25, 1] as const;
export const HOME_SECONDS = 0.7;
