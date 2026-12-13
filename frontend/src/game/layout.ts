// Where things sit in the pub. Game logic uses a 360x200 scene (close to 16:9).
// The renderer draws it at ART_SCALE times that size, so sprites and details
// have twice the pixel detail of the logic grid, then the canvas is stretched
// to fill the window with nearest-neighbour filtering.

import type { StationId } from './data/menu';

export const SCREEN_W = 360;
export const SCREEN_H = 200;
/** Art pixels per scene unit. */
export const ART_SCALE = 2;

export const COUNTER_LEFT = 20;
export const COUNTER_RIGHT = 312;

export const WALL_BOTTOM = 56;
export const COUNTER_TOP = 58;
export const COUNTER_BOTTOM = 76;

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

export interface StationSpot {
  id: StationId;
  /** Centre x of the station. */
  x: number;
  hit: Rect;
  /** Where the innkeeper stands to use it. */
  access: Point;
}

const station = (id: StationId, x: number): StationSpot => ({
  id, x, hit: { x: x - 16, y: 24, w: 32, h: 56 }, access: { x, y: 90 },
});

export const STATIONS: StationSpot[] = [
  station('tap', 58),
  station('jug', 118),
  station('cauldron', 188),
  station('oven', 262),
];

export const BIN = { x: 334, y: 84, hit: { x: 321, y: 72, w: 28, h: 28 }, access: { x: 322, y: 92 } };

export interface TableSpot {
  x: number;
  y: number;
  /** Where the guest stands. */
  seat: Point;
  /** Where the innkeeper stands to serve. */
  access: Point;
  hit: Rect;
}

const table = (x: number, y: number): TableSpot => ({
  x, y,
  seat: { x: x - 18, y },
  access: { x: x + 20, y: y + 2 },
  hit: { x: x - 32, y: y - 34, w: 52, h: 46 },
});

export const TABLES: TableSpot[] = [
  table(92, 122),
  table(190, 122),
  table(288, 122),
  table(141, 172),
  table(239, 172),
];

export const DOOR: Point = { x: 8, y: 160 };
export const INNKEEPER_START: Point = { x: 180, y: 92 };

export function inRect(p: Point, r: Rect): boolean {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}
