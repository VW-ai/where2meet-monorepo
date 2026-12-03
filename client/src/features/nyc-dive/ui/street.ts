import { ROUND_MAX_BLOCKS } from '../model/dive';

export const START = 0.08;
const SPAN = 0.82;
export const MISS_SPOT = START + 0.11;
export const PARALLAX = 0.06;
const PRINT_STEP = 0.06;
const PRINT_LAG = 0.045;
export const FIRST_PRINT = START + 0.065;
export const STAMP_SPOT = START + 0.1;

export const spotOf = (blocks: number) => START + (SPAN * blocks) / ROUND_MAX_BLOCKS;

export const onMap = (spot: number) => spot + (spot - START) * PARALLAX;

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

export const walkSeconds = (blocks: number) => 0.4 + (0.6 * blocks) / ROUND_MAX_BLOCKS;

export const EASE_WALK = [0.42, 0, 0.18, 1] as const;
export const EASE_STOP = [0.2, 0.6, 0.3, 1] as const;
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_BACK = [0.34, 1.56, 0.64, 1] as const;
export const EASE_PAN = [0.32, 0.72, 0, 1] as const;
export const PAN_SECONDS = 0.45;
