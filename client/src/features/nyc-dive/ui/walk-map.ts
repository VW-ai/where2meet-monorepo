import { ROUND_MAX_BLOCKS } from '../model/dive';
import type { FromHome } from './globe';

export const MAP_W = 360;
export const MAP_L = 22;
export const MAP_R = 318;
export const TOP = 34;
export const ROW = 32;
export const ZONE_NAMES = ['Main drag', 'Side street', 'Back alley', 'Off the map'];
export const ZONE_FILL = ['#ebe3d5', '#efe8dc', '#e9dfd1', '#fffdfa'];
export const AVENUES = [[40, 58, 76, 94], [118, 150], [212], []];
export const PARKS = [
  [130, 1],
  [166, 3],
  [142, 5],
  [176, 6],
] as const;

export const LANE_STEP = 0.11;
export const ROAD_SECONDS = 0.34;
export const PIN_DELAY = 0.26;
export const PIN_SECONDS = 0.3;
export const laneStart = (index: number) => 0.1 + index * LANE_STEP;
export const lanesEnd = (lanes: number) => laneStart(lanes - 1) + 0.56;

export const mapX = (blocks: number) => MAP_L + ((MAP_R - MAP_L) * blocks) / ROUND_MAX_BLOCKS;
export const mapHeight = (lanes: number) => TOP + lanes * ROW + 10;
export const laneY = (index: number) => TOP + index * ROW + ROW / 2;
export const zoneFrom = (zone: number) => (zone === 0 ? 0 : mapX(zone * 25));
export const zoneTo = (zone: number) => (zone === 3 ? MAP_R + 6 : mapX((zone + 1) * 25));
export const EDGE = mapX(75) + 4;

/**
 * One round on the summary. On the globe a walk sets off on `bearing` for its blocks, and its pin
 * goes at `at`, where the answer really is, when the answer has coordinates.
 */
export type Lane =
  | { color: string; blocks: number; bearing: number; at: FromHome | null }
  | { miss: true; bearing: number }
  | null;
