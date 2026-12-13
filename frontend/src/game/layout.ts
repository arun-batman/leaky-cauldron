// Where things sit in the pub. The scene is drawn at 320x200 and scaled up with
// nearest-neighbour filtering for the chunky retro look.

import type { StationId } from './data/menu';

export const SCREEN_W = 320;
export const SCREEN_H = 200;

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
  station('tap', 52),
  station('jug', 104),
  station('cauldron', 164),
  station('oven', 228),
];

export const BIN = { x: 292, y: 84, hit: { x: 280, y: 74, w: 26, h: 26 }, access: { x: 280, y: 92 } };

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
  table(84, 122),
  table(168, 122),
  table(252, 122),
  table(126, 172),
  table(210, 172),
];

export const DOOR: Point = { x: 8, y: 160 };
export const INNKEEPER_START: Point = { x: 160, y: 92 };

export function inRect(p: Point, r: Rect): boolean {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}
