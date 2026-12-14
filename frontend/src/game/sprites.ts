// Original pixel art, authored as text grids. Each character in a grid is a
// palette key; '.' is transparent. Grids are baked once into small canvases.

import type { Look } from './data/characters';
import type { ItemId } from './data/menu';
import { ART_SCALE } from './layout';

type Palette = Record<string, string>;

const CLEAR = '.';
/** Palette keys that are never shaded (outlines and eyes keep their exact colour). */
const UNSHADED = new Set(['k', 'e', 'g']);

/**
 * Scale2x (EPX) pixel-art upscaler on a palette grid: doubles the size and
 * rounds off diagonal steps, so sprites keep a hand-drawn look at twice the detail.
 */
export function scale2x(rows: string[]): string[] {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const at = (x: number, y: number) => (y < 0 || y >= h || x < 0 || x >= w ? CLEAR : (rows[y][x] ?? CLEAR));
  const out: string[][] = Array.from({ length: h * 2 }, () => new Array<string>(w * 2).fill(CLEAR));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      const a = at(x, y - 1);
      const b = at(x + 1, y);
      const c = at(x - 1, y);
      const d = at(x, y + 1);
      out[y * 2][x * 2] = c === a && c !== d && a !== b ? a : p;
      out[y * 2][x * 2 + 1] = a === b && a !== c && b !== d ? b : p;
      out[y * 2 + 1][x * 2] = d === c && d !== b && c !== a ? c : p;
      out[y * 2 + 1][x * 2 + 1] = b === d && b !== a && d !== c ? d : p;
    }
  }
  return out.map((r) => r.join(''));
}

/** Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour. */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/**
 * Colour each grid cell, adding a light rim where the top meets the outline
 * and a shadow on the lower-right edge, as if lit from the top left.
 */
export function shadeGrid(rows: string[], palette: Palette): (string | null)[][] {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const edge = (x: number, y: number) => {
    const ch = y < 0 || y >= h || x < 0 || x >= w ? CLEAR : (rows[y][x] ?? CLEAR);
    return ch === CLEAR || ch === 'k';
  };
  return rows.map((row, y) =>
    Array.from({ length: w }, (_, x) => {
      const ch = row[x] ?? CLEAR;
      const col = palette[ch];
      if (ch === CLEAR || !col) return null;
      if (UNSHADED.has(ch)) return col;
      if (edge(x, y - 1) || edge(x - 1, y)) return shade(col, 0.22);
      if (edge(x, y + 1) || edge(x + 1, y)) return shade(col, -0.25);
      return col;
    }),
  );
}

/** Upscale, shade and paint a grid into a canvas at twice its size. */
function bake(rows: string[], palette: Palette): HTMLCanvasElement {
  const grid = shadeGrid(scale2x(rows), palette);
  const c = document.createElement('canvas');
  c.height = grid.length;
  c.width = grid[0]?.length ?? 0;
  const ctx = c.getContext('2d')!;
  grid.forEach((row, y) =>
    row.forEach((col, x) => {
      if (!col) return;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return c;
}

/** Sprites are baked at ART_SCALE; this draws one at its size in scene units. */
export function drawSprite(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, flip = false, scale = 1) {
  const w = (img.width / ART_SCALE) * scale;
  const h = (img.height / ART_SCALE) * scale;
  if (!flip) {
    ctx.drawImage(img, x, y, w, h);
    return;
  }
  ctx.save();
  ctx.translate(x + w, y);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
}

export function spriteSize(img: HTMLCanvasElement): { w: number; h: number } {
  return { w: img.width / ART_SCALE, h: img.height / ART_SCALE };
}

/** Stamp `layer` over `base`; '.' in the layer keeps what is underneath. */
function overlay(base: string[], layer: string[], offsetY = 0): string[] {
  const out = [...base];
  layer.forEach((row, i) => {
    const y = i + offsetY;
    const cur = [...(out[y] ?? '.'.repeat(row.length))];
    [...row].forEach((ch, x) => {
      if (ch !== '.') cur[x] = ch;
    });
    out[y] = cur.join('');
  });
  return out;
}

// ---- People (14 x 26) ---------------------------------------------------------

const BODY = [
  '..............', // 0
  '..............',
  '..............',
  '..............',
  '..............',
  '..............', // 5
  '...kkkkkkkk...',
  '..kssssssssk..',
  '..kssssssssk..',
  '..kssessessk..',
  '..kssssssssk..', // 10
  '..ksssmmsssk..',
  '...kssssssk...',
  '....kkkkkk....',
  '...krraarrk...',
  '..krrraarrrk..', // 15
  '.krrrraarrrrk.',
  '.krrrraarrrrk.',
  '.kRrrraarrrRk.',
  '.ksRrrrrrrRsk.',
  '..kRrrrrrrRk..', // 20
  '..kRrrrrrrRk..',
  '..kRRrrrrRRk..',
  '..kRRRRRRRRk..',
  '..kkkkkkkkkk..',
  '...kk....kk...', // 25
];

const HAIR_SHORT = [
  '....kkkkkk....',
  '...khhhhhhk...',
  '..khhhhhhhhk..',
  '..khhsssshhk..',
];

const HAIR_LONG_SIDES = [
  '.kh........hk.',
  '.kh........hk.',
  '.kh........hk.',
  '.kh........hk.',
  '..kh......hk..',
  '...kh....hk...',
];

const BEARD = [
  '...b......b...',
  '...bbbbbbbb...',
  '...bbbbbbbb...',
  '....bbbbbb....',
  '.....bbbb.....',
  '......bb......',
];

const GLASSES = ['...ggeggegg...'];

const HAT = [
  '.........kk...',
  '........ktk...',
  '.......kttk...',
  '......ktttk...',
  '.....kttttk...',
  '...kTTTTTTTTk.',
  '.kttttttttttk.',
];

const APRON = [
  '...kwwwwwwk...',
  '..kwwwwwwwwk..',
  '..kwwwwwwwwk..',
  '..kwwwwwwwwk..',
  '..kwwwwwwwwk..',
  '...kwwwwwwk...',
];

export function personRows(look: Look, apron = false): string[] {
  let rows = [...BODY];
  if (look.hairStyle === 'short' || look.hairStyle === 'long') rows = overlay(rows, HAIR_SHORT, 5);
  if (look.hairStyle === 'long') rows = overlay(rows, HAIR_LONG_SIDES, 8);
  if (look.hairStyle === 'bald') rows = overlay(rows, ['...khk..khk...'], 7);
  if (look.glasses) rows = overlay(rows, GLASSES, 9);
  if (look.beard) rows = overlay(rows, BEARD, 11);
  if (look.hat) rows = overlay(rows, HAT, 0);
  if (apron) rows = overlay(rows, APRON, 17);
  return rows;
}

function personPalette(look: Look): Palette {
  return {
    k: '#140c10',
    s: look.skin,
    e: '#140c10',
    m: '#9a4a3a',
    h: look.hair,
    r: look.robe,
    R: look.robeShade,
    a: look.accent,
    b: look.beard ?? look.hair,
    g: '#30303a',
    t: look.hat ?? look.robe,
    T: look.accent,
    w: '#f2ead8',
  };
}

const personCache = new Map<string, HTMLCanvasElement>();

export function personSprite(key: string, look: Look, apron = false): HTMLCanvasElement {
  let c = personCache.get(key);
  if (!c) {
    c = bake(personRows(look, apron), personPalette(look));
    personCache.set(key, c);
  }
  return c;
}

// ---- Items (8 x 8) ------------------------------------------------------------

const ITEM_ART: Record<ItemId | 'burnt', { rows: string[]; palette: Palette }> = {
  butterbeer: {
    rows: [
      '........',
      '.wwwww..',
      'kwwwwwk.',
      'kyyyyykk',
      'kyyyyy.k',
      'kYYYYYkk',
      'kYYYYYk.',
      '.kkkkk..',
    ],
    palette: { k: '#2a160c', w: '#fff4d6', y: '#e0a03a', Y: '#b87420' },
  },
  pumpkinJuice: {
    rows: [
      '........',
      'kkkkkkkk',
      'kooooook',
      '.kOOOOk.',
      '..kOOk..',
      '...kk...',
      '...kk...',
      '.kkkkkk.',
    ],
    palette: { k: '#4a3010', o: '#ff9a2a', O: '#d86a10' },
  },
  stew: {
    rows: [
      '..w..w..',
      '...w..w.',
      'kkkkkkkk',
      'knngnnnk',
      'kccccccc',
      '.kcccck.',
      '..kkkk..',
      '........',
    ],
    palette: { k: '#1a1010', n: '#8a4a22', g: '#5aa040', c: '#c8c0b0', w: '#d8d8e8' },
  },
  pie: {
    rows: [
      '........',
      '........',
      '...kkk..',
      '..kpppk.',
      '.kpPpPpk',
      'kppppppk',
      'kddddddk',
      '.kkkkkk.',
    ],
    palette: { k: '#2a160c', p: '#f0c060', P: '#b07a30', d: '#d8d0c8' },
  },
  burnt: {
    rows: [
      '..s..s..',
      '.s..s...',
      '..xxxx..',
      '.xxXxxx.',
      'xxxxxXxx',
      '.xXxxxx.',
      '..xxxx..',
      '........',
    ],
    palette: { x: '#1a1414', X: '#4a2a1a', s: '#6a6a6a' },
  },
};

const itemCache = new Map<string, HTMLCanvasElement>();

export function itemSprite(id: ItemId | 'burnt'): HTMLCanvasElement {
  let c = itemCache.get(id);
  if (!c) {
    c = bake(ITEM_ART[id].rows, ITEM_ART[id].palette);
    itemCache.set(id, c);
  }
  return c;
}

// ---- Tiny 3x5 pixel font for floating numbers ---------------------------------

const GLYPHS: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111',
  '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001001001001',
  '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '-': '000000111000000',
  g: '000111101111001', '!': '010010010000010', '?': '111001011000010', z: '000111011100111',
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', '.': '000000000000010', "'": '010010000000000',
};

/**
 * Draw text in the built-in 3x5 pixel font, centred on x. `size` is the size of
 * one font pixel in scene units (0.5 is one art pixel, for small labels).
 */
export function drawPixelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, size = 1) {
  const width = (text.length * 4 - 1) * size;
  let cx = Math.round((x - width / 2) * ART_SCALE) / ART_SCALE;
  const cy = Math.round(y * ART_SCALE) / ART_SCALE;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (g) {
      for (let i = 0; i < 15; i++) {
        if (g[i] === '1') {
          const px = cx + (i % 3) * size;
          const py = cy + Math.floor(i / 3) * size;
          const shadowOffset = Math.max(size, 1 / ART_SCALE);
          ctx.fillStyle = '#140c10';
          ctx.fillRect(px + shadowOffset, py + shadowOffset, size, size);
          ctx.fillStyle = color;
          ctx.fillRect(px, py, size, size);
        }
      }
    }
    cx += 4 * size;
  }
}
