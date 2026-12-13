// Where things sit in the pub. There are two layouts of the same room:
//   LANDSCAPE 360x200 (close to 16:9) for desktops, laptops, sideways phones and tablets;
//   PORTRAIT  240x360 for upright phones and tablets.
// The renderer draws a layout at ART_SCALE times its size, so sprites and details
// have twice the pixel detail of the logic grid, then the canvas is stretched to
// fill the window with nearest-neighbour filtering.

import type { StationId } from './data/menu';

/** Art pixels per scene unit. */
export const ART_SCALE = 2;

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

export interface BinSpot {
  x: number;
  y: number;
  hit: Rect;
  access: Point;
}

export interface TableSpot {
  x: number;
  y: number;
  /** Where the guest stands. */
  seat: Point;
  /** Where the innkeeper stands to serve. */
  access: Point;
  hit: Rect;
}

export interface Layout {
  name: 'landscape' | 'portrait';
  width: number;
  height: number;
  stations: StationSpot[];
  bin: BinSpot;
  tables: TableSpot[];
  door: Point;
  innkeeperStart: Point;
  counterLeft: number;
  counterRight: number;
  /** Decoration: x positions of windows, wall candles and wall posts. */
  windows: number[];
  candles: number[];
  posts: number[];
  shelf: { x: number; bottles: number };
}

const station = (id: StationId, x: number): StationSpot => ({
  id, x, hit: { x: x - 16, y: 24, w: 32, h: 56 }, access: { x, y: 90 },
});

const table = (x: number, y: number): TableSpot => ({
  x, y,
  seat: { x: x - 18, y },
  access: { x: x + 20, y: y + 2 },
  hit: { x: x - 32, y: y - 34, w: 52, h: 46 },
});

const bin = (x: number, y: number, access: Point): BinSpot => ({
  x, y, hit: { x: x - 13, y: y - 12, w: 28, h: 28 }, access,
});

export const LANDSCAPE: Layout = {
  name: 'landscape',
  width: 360,
  height: 200,
  stations: [station('tap', 58), station('jug', 118), station('cauldron', 188), station('oven', 262)],
  bin: bin(334, 84, { x: 322, y: 92 }),
  tables: [table(92, 122), table(190, 122), table(288, 122), table(141, 172), table(239, 172)],
  door: { x: 8, y: 160 },
  innkeeperStart: { x: 180, y: 92 },
  counterLeft: 20,
  counterRight: 312,
  windows: [82, 296],
  candles: [138, 222],
  posts: [0, 150, 354],
  shelf: { x: 8, bottles: 10 },
};

export const PORTRAIT: Layout = {
  name: 'portrait',
  width: 240,
  height: 360,
  stations: [station('tap', 30), station('jug', 84), station('cauldron', 146), station('oven', 206)],
  bin: bin(222, 104, { x: 206, y: 108 }),
  tables: [table(66, 146), table(186, 146), table(126, 214), table(66, 284), table(186, 284)],
  door: { x: 8, y: 330 },
  innkeeperStart: { x: 120, y: 92 },
  counterLeft: 4,
  counterRight: 236,
  windows: [100],
  candles: [54, 170],
  posts: [0, 120, 234],
  shelf: { x: 4, bottles: 6 },
};

/** Pick the layout that fits a viewport best. */
export function layoutFor(width: number, height: number): Layout {
  return height > width ? PORTRAIT : LANDSCAPE;
}

export function inRect(p: Point, r: Rect): boolean {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}
