// Original pixel art, authored as text grids. Each character in a grid is a
// palette key; '.' is transparent. Grids are baked once into small canvases.

import type { Look } from './data/characters';
import type { ItemId } from './data/menu';

type Palette = Record<string, string>;

function bake(rows: string[], palette: Palette): HTMLCanvasElement {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const col = palette[ch];
      if (ch === '.' || !col) return;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  return c;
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
};

export function drawPixelText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  const width = text.length * 4 - 1;
  let cx = Math.round(x - width / 2);
  const cy = Math.round(y);
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (g) {
      for (let i = 0; i < 15; i++) {
        if (g[i] === '1') {
          const px = cx + (i % 3);
          const py = cy + Math.floor(i / 3);
          ctx.fillStyle = '#140c10';
          ctx.fillRect(px + 1, py + 1, 1, 1);
          ctx.fillStyle = color;
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
    cx += 4;
  }
}
