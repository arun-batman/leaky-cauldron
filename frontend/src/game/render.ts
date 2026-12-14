// Draws the pub for the game's current layout. Positions are in scene units; the context is scaled
// by ART_SCALE, so half units (P) are single art pixels used for fine detail.

import { INNKEEPER_LOOK } from './data/characters';
import { MENU } from './data/menu';
import { tutorialHint } from './tutorial';
import { isUnlocked, type GameState, type Guest, type StationState, type Target } from './engine';
import { ART_SCALE, COUNTER_BOTTOM, COUNTER_TOP, WALL_BOTTOM, type Layout, type Rect } from './layout';
import { drawPixelText, drawSprite, itemSprite, personSprite, shade, spriteSize } from './sprites';

/** One art pixel, in scene units. */
const P = 1 / ART_SCALE;

const C = {
  outline: '#140c10',
  brick: '#6a3428',
  mortar: '#2e1712',
  beam: '#3a2414',
  beamLight: '#5a3a20',
  floor: '#7a5230',
  floorLine: '#3e2614',
  counter: '#7a4a26',
  counterTop: '#b07040',
  counterShade: '#4a2a14',
  window: '#1a2a5a',
  windowLight: '#3a5aa0',
  stone: '#77727c',
  stoneDark: '#45424a',
  fire1: '#ff7a1a',
  fire2: '#ffd84a',
  tableTop: '#b07840',
  tableShade: '#4a2e18',
  barGood: '#5ad05a',
  barMid: '#f0c040',
  barLow: '#e04a3a',
  bubble: '#f2ead8',
  highlight: '#ffe890',
};

/** Small deterministic hash so textures look random but never flicker. */
function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function snap(v: number) {
  return Math.round(v * ART_SCALE) / ART_SCALE;
}

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), snap(w), snap(h));
}

/** A filled box with a one-art-pixel outline, light top edge and dark bottom edge. */
function bevel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  rect(ctx, x, y, w, h, C.outline);
  rect(ctx, x + P, y + P, w - 2 * P, h - 2 * P, color);
  rect(ctx, x + P, y + P, w - 2 * P, P, shade(color, 0.25));
  rect(ctx, x + P, y + h - 2 * P, w - 2 * P, P, shade(color, -0.3));
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = 'rgba(10,4,2,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A soft pulsing outline that says "tap me". */
function pulse(ctx: CanvasRenderingContext2D, r: Rect, t: number, color: string) {
  ctx.save();
  ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 6);
  outlineRect(ctx, r, color);
  ctx.restore();
}

/** Bouncing arrow pointing down at the top of a rectangle. */
function drawArrow(ctx: CanvasRenderingContext2D, r: Rect, t: number) {
  const cx = r.x + r.w / 2;
  const tip = Math.max(10, r.y) - Math.abs(Math.sin(t * 5)) * 4;
  const rows = [[-6, 6], [-5, 5], [-4, 4], [-3, 3], [-2, 2], [-1, 1]];
  // Shaft
  rect(ctx, cx - 2.5, tip - 14, 5, 8, C.outline);
  rect(ctx, cx - 2, tip - 14, 4, 8, C.highlight);
  // Head
  rows.forEach(([a, b], i) => {
    rect(ctx, cx + a - 0.5, tip - 7 + i, b - a + 1, 1, C.outline);
    rect(ctx, cx + a, tip - 7 + i, b - a, 1, i === rows.length - 1 ? C.outline : C.highlight);
  });
  pulse(ctx, r, t, C.highlight);
}

function outlineRect(ctx: CanvasRenderingContext2D, r: Rect, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = P * 2;
  ctx.strokeRect(r.x + P, r.y + P, r.w - 2 * P, r.h - 2 * P);
}

// ---- Room ---------------------------------------------------------------------

function drawWall(ctx: CanvasRenderingContext2D, L: Layout) {
  rect(ctx, 0, 0, L.width, WALL_BOTTOM, C.mortar);
  for (let row = 0; row < 9; row++) {
    const y = 5 + row * 6;
    const offset = row % 2 ? 6 : 0;
    for (let x = -offset; x < L.width; x += 12) {
      const tone = shade(C.brick, (hash(x, row) - 0.5) * 0.35);
      rect(ctx, x + P, y + P, 12 - 2 * P, 6 - 2 * P, tone);
      rect(ctx, x + P, y + P, 12 - 2 * P, P, shade(tone, 0.18));
      rect(ctx, x + P, y + 6 - 2 * P, 12 - 2 * P, P, shade(tone, -0.3));
      if (hash(row, x) > 0.8) rect(ctx, x + 3 + hash(x, x) * 5, y + 2, 1, P, shade(tone, -0.25)); // chips
    }
  }
  // Wood panelling along the bottom of the wall, behind the counter and bin
  const panel = '#5a3a20';
  rect(ctx, 0, WALL_BOTTOM, L.width, COUNTER_BOTTOM - WALL_BOTTOM, panel);
  rect(ctx, 0, WALL_BOTTOM, L.width, 1, C.beamLight);
  rect(ctx, 0, WALL_BOTTOM + 1, L.width, P, shade(panel, -0.4));
  for (let x = 2; x < L.width; x += 14) {
    rect(ctx, x, WALL_BOTTOM + 3, 11, COUNTER_BOTTOM - WALL_BOTTOM - 5, shade(panel, -0.12));
    rect(ctx, x, WALL_BOTTOM + 3, 11, P, shade(panel, -0.35));
    rect(ctx, x, COUNTER_BOTTOM - 2.5, 11, P, shade(panel, 0.2));
  }
  // Ceiling beam and posts
  rect(ctx, 0, 0, L.width, 5, C.beam);
  rect(ctx, 0, 4, L.width, P, C.beamLight);
  rect(ctx, 0, 5, L.width, P, 'rgba(0,0,0,0.4)');
  for (const x of L.posts) {
    rect(ctx, x, 0, 6, WALL_BOTTOM, C.beam);
    rect(ctx, x + P, 0, P, WALL_BOTTOM, C.beamLight);
    rect(ctx, x + 6 - P, 0, P, WALL_BOTTOM, shade(C.beam, -0.4));
  }
}

function drawWindow(ctx: CanvasRenderingContext2D, wx: number, t: number) {
  rect(ctx, wx - 2, 8, 24, 24, C.beam);
  rect(ctx, wx - 1, 9, 22, 22, shade(C.beam, -0.3));
  rect(ctx, wx, 10, 20, 20, C.window);
  // Night sky: a few twinkling stars and the moon
  for (let i = 0; i < 6; i++) {
    const on = hash(i, Math.floor(t * 1.5) + wx) > 0.3;
    if (on) rect(ctx, wx + 1 + hash(i, wx) * 18, 11 + hash(wx, i) * 8, P, P, '#e8e8ff');
  }
  rect(ctx, wx + 13, 12, 4, 4, '#f2f0d0');
  rect(ctx, wx + 13, 12, 1.5, 1.5, C.window);
  rect(ctx, wx, 24, 20, 6, '#22305e');
  // Glass shine and mullions
  rect(ctx, wx + 2, 12, P, 6, C.windowLight);
  rect(ctx, wx + 3, 12, P, 3, C.windowLight);
  rect(ctx, wx + 9, 10, 2, 20, C.beam);
  rect(ctx, wx, 19, 20, 2, C.beam);
  rect(ctx, wx - 3, 31, 26, 2, C.beamLight);
}

function drawShelf(ctx: CanvasRenderingContext2D, L: Layout) {
  const sx = L.shelf.x;
  const sw = L.shelf.bottles * 6 + 2;
  rect(ctx, sx, 34, sw, 2, C.beamLight);
  rect(ctx, sx, 36, sw, P, shade(C.beam, -0.4));
  const bottles = ['#3a8a4a', '#8a2a4a', '#2a5a9a', '#c0a030', '#6a3a8a'];
  for (let i = 0; i < L.shelf.bottles; i++) {
    const bx = sx + 3 + i * 6;
    const col = bottles[i % bottles.length];
    const tall = i % 3 === 0 ? 2 : 0;
    rect(ctx, bx, 26 - tall, 4, 8 + tall, C.outline);
    rect(ctx, bx + P, 26 - tall + P, 3, 7 + tall, col);
    rect(ctx, bx + P, 27 - tall, P, 5, shade(col, 0.45));
    rect(ctx, bx + 1, 23 - tall, 2, 3, shade(col, -0.3));
    rect(ctx, bx + 1, 22.5 - tall, 2, P, '#c8b080');
  }
}

function drawCandle(ctx: CanvasRenderingContext2D, cx: number, t: number) {
  rect(ctx, cx - 1, 25, 6, 1, '#9a8a6a');
  rect(ctx, cx + 1, 18, 2, 7, '#f2ead8');
  rect(ctx, cx + 2.5, 18, P, 7, '#c8bca4');
  const f = Math.sin(t * 13 + cx) > 0 ? P : 0;
  rect(ctx, cx + 1, 14.5 - f, 2, 3.5 + f, C.fire1);
  rect(ctx, cx + 1.5, 15.5 - f, 1, 2 + f, C.fire2);
  rect(ctx, cx + 1.5, 17.5, 1, P, '#fff8e0');
}

function drawFloor(ctx: CanvasRenderingContext2D, L: Layout) {
  rect(ctx, 0, COUNTER_BOTTOM, L.width, L.height - COUNTER_BOTTOM, C.floor);
  let row = 0;
  for (let y = COUNTER_BOTTOM; y < L.height; y += 8, row++) {
    const off = (row % 3) * 22;
    for (let x = off - 66; x < L.width; x += 66) {
      const tone = shade(C.floor, (hash(x, row) - 0.5) * 0.22);
      rect(ctx, x, y, 66, 8, tone);
      rect(ctx, x, y + P, 66, P, shade(tone, 0.12));
      // Grain
      for (let g = 0; g < 3; g++) {
        const gy = y + 2 + hash(x + g, row) * 4;
        const gx = x + hash(row, x + g) * 40;
        rect(ctx, gx, gy, 10 + hash(g, x) * 14, P, shade(tone, -0.12));
      }
      rect(ctx, x, y, P, 8, C.floorLine);
      rect(ctx, x + 2, y + 2, P, P, '#2a1a10');
      rect(ctx, x + 2, y + 6, P, P, '#2a1a10');
    }
    rect(ctx, 0, y, L.width, P, C.floorLine);
  }
  // Shadow the counter throws on the floor
  rect(ctx, L.counterLeft, COUNTER_BOTTOM, L.counterRight - L.counterLeft, 2, 'rgba(0,0,0,0.25)');
}

function drawDoor(ctx: CanvasRenderingContext2D, L: Layout) {
  const y0 = L.door.y - 32;
  rect(ctx, 0, y0 - 2, 12, 48, C.beam);
  rect(ctx, 0, y0, 9, 44, '#4a2a14');
  for (let i = 0; i < 3; i++) rect(ctx, 0, y0 + 2 + i * 14, 9, P, shade('#4a2a14', -0.35));
  rect(ctx, 1, y0, P, 44, shade('#4a2a14', 0.2));
  rect(ctx, 6, y0 + 22, 2, 2, C.fire2);
  rect(ctx, 6, y0 + 22, P, P, '#fff8c0');
  // Doormat
  rect(ctx, 10, L.door.y - 2, 14, 8, '#6a2a2a');
  rect(ctx, 10, L.door.y - 2, 14, P, '#8a4a3a');
}

function drawCounter(ctx: CanvasRenderingContext2D, L: Layout) {
  const w = L.counterRight - L.counterLeft;
  rect(ctx, L.counterLeft, COUNTER_TOP - P, w, P, C.outline);
  rect(ctx, L.counterLeft, COUNTER_TOP, w, 4, C.counterTop);
  rect(ctx, L.counterLeft, COUNTER_TOP, w, P, shade(C.counterTop, 0.3));
  rect(ctx, L.counterLeft, COUNTER_TOP + 3.5, w, P, shade(C.counterTop, -0.3));
  rect(ctx, L.counterLeft, COUNTER_TOP + 4, w, COUNTER_BOTTOM - COUNTER_TOP - 4, C.counter);
  for (let x = L.counterLeft + 6; x < L.counterRight - 4; x += 24) {
    rect(ctx, x, COUNTER_TOP + 6, 18, 10, shade(C.counter, -0.12));
    rect(ctx, x, COUNTER_TOP + 6, 18, P, shade(C.counter, -0.35));
    rect(ctx, x, COUNTER_TOP + 15.5, 18, P, shade(C.counter, 0.2));
  }
  rect(ctx, L.counterLeft, COUNTER_BOTTOM - 2, w, 2, C.counterShade);
  rect(ctx, L.counterLeft, COUNTER_BOTTOM - P, w, P, C.outline);
}

// ---- Stations -----------------------------------------------------------------

function drawStationBody(ctx: CanvasRenderingContext2D, st: StationState, x: number, t: number) {
  const cooking = st.status === 'cooking';
  switch (st.id) {
    case 'tap': {
      // Barrel on a cradle, staves and iron hoops
      rect(ctx, x - 10, 54, 20, 3, C.beam);
      ctx.fillStyle = C.outline;
      ctx.beginPath();
      ctx.ellipse(x, 44, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a2a';
      ctx.beginPath();
      ctx.ellipse(x, 44, 12.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -9; i <= 9; i += 3) rect(ctx, x + i, 35, P, 18, '#6a4220');
      rect(ctx, x - 11, 37, 22, 1.5, '#4a4a52');
      rect(ctx, x - 11, 37, 22, P, '#8a8a96');
      rect(ctx, x - 11, 50, 22, 1.5, '#4a4a52');
      rect(ctx, x - 11, 50, 22, P, '#8a8a96');
      rect(ctx, x - 8, 38, 2, 10, 'rgba(255,230,180,0.25)');
      rect(ctx, x - 2, 45, 4, 2, '#c0a040');
      rect(ctx, x - 1, 47, 2, 5, '#c0a040');
      rect(ctx, x - 1, 47, P, 5, '#f0d880');
      if (cooking) rect(ctx, x - P, 52 + (Math.floor(t * 12) % 3), 1, 2, '#e0a03a');
      break;
    }
    case 'jug': {
      // Giant pumpkin with a brass spigot
      ctx.fillStyle = C.outline;
      ctx.beginPath();
      ctx.ellipse(x, 47, 13, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const ribs = ['#c86a14', '#e07a1a', '#f08a2a', '#e07a1a', '#c86a14'];
      ribs.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x - 8 + i * 4, 47, 5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      rect(ctx, x - 3, 40, 1, 4, '#ffc070');
      rect(ctx, x - 1, 35, 2.5, 4, '#3a6a2a');
      rect(ctx, x - 1, 35, P, 4, '#6a9a4a');
      rect(ctx, x + 1.5, 36, 3, 1, '#4a8a3a');
      rect(ctx, x + 10, 49, 5, 2, '#c0a040');
      rect(ctx, x + 10, 49, 5, P, '#f0d880');
      if (cooking) rect(ctx, x + 13.5, 51 + (Math.floor(t * 12) % 3), 1, 2, '#ff9a2a');
      break;
    }
    case 'cauldron': {
      const f = Math.floor(t * 8) % 2;
      // Logs and fire
      rect(ctx, x - 9, 54, 18, 2, '#4a2a14');
      rect(ctx, x - 9, 54, 18, P, '#6a4220');
      if (cooking) {
        rect(ctx, x - 8, 51 - f, 16, 3 + f, C.fire1);
        rect(ctx, x - 5, 52 - f * P, 10, 2, C.fire2);
        rect(ctx, x - 2, 52.5, 4, 1, '#fff8d0');
      }
      // Pot
      ctx.fillStyle = C.outline;
      ctx.beginPath();
      ctx.ellipse(x, 43, 14, 10, 0, 0, Math.PI);
      ctx.fill();
      rect(ctx, x - 14, 36, 28, 7, C.outline);
      ctx.fillStyle = '#2a2a30';
      ctx.beginPath();
      ctx.ellipse(x, 43, 13, 9, 0, 0, Math.PI);
      ctx.fill();
      rect(ctx, x - 13, 37, 26, 6, '#2a2a30');
      rect(ctx, x - 10, 38, 2, 10, '#4a4a56');
      rect(ctx, x - 9.5, 38, P, 7, '#6a6a7a');
      // Rim and brew
      rect(ctx, x - 14.5, 35, 29, 2, '#3e3e48');
      rect(ctx, x - 14.5, 35, 29, P, '#6a6a7a');
      rect(ctx, x - 12, 34, 24, 1.5, '#5a8a3a');
      rect(ctx, x - 10, 34, 6, P, '#8ac05a');
      if (cooking) {
        const b = Math.floor(t * 6) % 4;
        rect(ctx, x - 7 + b * 4, 32 - b * P * 2, 2, 2, '#8ac05a');
        rect(ctx, x - 6.5 + b * 4, 32 - b * P * 2, P, P, '#d0f0a0');
        rect(ctx, x + 4 - b * 3, 30 - b, 1.5, 1.5, 'rgba(200,240,170,0.7)');
      }
      break;
    }
    case 'oven': {
      // Stone hearth built into the wall
      rect(ctx, x - 17, 20, 34, 38, C.stoneDark);
      for (let row = 0; row < 6; row++) {
        const y = 20 + row * 6.5;
        for (let xx = x - 17 + (row % 2) * 4; xx < x + 17; xx += 8) {
          const w = Math.min(7.5, x + 17 - xx);
          const tone = shade(C.stone, (hash(xx, row) - 0.5) * 0.3);
          rect(ctx, xx, y, w, 6, tone);
          rect(ctx, xx, y, w, P, shade(tone, 0.25));
          rect(ctx, xx, y + 5.5, w, P, shade(tone, -0.3));
        }
      }
      // Arch opening
      rect(ctx, x - 10, 36, 20, 22, C.outline);
      ctx.fillStyle = C.outline;
      ctx.beginPath();
      ctx.ellipse(x, 37, 10, 6, 0, Math.PI, 0);
      ctx.fill();
      rect(ctx, x - 9, 37, 18, 21, '#1a0e0a');
      ctx.fillStyle = '#1a0e0a';
      ctx.beginPath();
      ctx.ellipse(x, 37.5, 9, 5, 0, Math.PI, 0);
      ctx.fill();
      if (cooking) {
        const f = Math.floor(t * 8) % 2;
        rect(ctx, x - 7, 52 - f, 14, 6 + f, C.fire1);
        rect(ctx, x - 5, 54, 10, 4, C.fire2);
        rect(ctx, x - 2, 55, 4, 2, '#fff8d0');
      } else {
        rect(ctx, x - 7, 55, 14, 3, '#3a1a10');
        rect(ctx, x - 4, 56, 2, 1, '#a03a10');
      }
      // Mantel
      rect(ctx, x - 19, 19, 38, 2.5, C.beamLight);
      rect(ctx, x - 19, 19, 38, P, shade(C.beamLight, 0.3));
      break;
    }
  }
}

function drawStation(ctx: CanvasRenderingContext2D, L: Layout, s: GameState, st: StationState, t: number) {
  const x = L.stations.find((p) => p.id === st.id)!.x;
  drawStationBody(ctx, st, x, t);

  if (!isUnlocked(s, st.item)) {
    ctx.fillStyle = 'rgba(10,6,8,0.65)';
    ctx.fillRect(x - 17, 20, 34, 40);
    drawPixelText(ctx, `${MENU[st.item].unlockDay}`, x, 38, '#a09080');
    return;
  }

  // Icon and name on the counter front, so every station says what it makes
  drawSprite(ctx, itemSprite(st.item), x - 4, COUNTER_TOP + 3);
  drawPixelText(ctx, MENU[st.item].label, x, COUNTER_TOP + 12, '#f2ead8');

  if (st.status === 'cooking') {
    const p = st.timer / MENU[st.item].prepTime;
    bevel(ctx, x - 11, 12, 22, 4, '#1a1a1a');
    rect(ctx, x - 10, 13, 20 * p, 2, C.barGood);
    rect(ctx, x - 10, 13, 20 * p, P, shade(C.barGood, 0.4));
  } else if (st.status === 'ready') {
    pulse(ctx, L.stations.find((p) => p.id === st.id)!.hit, t, C.barGood);
    const bob = (Math.floor(t * 4) % 2) * P * 2;
    drawSprite(ctx, itemSprite(st.item), x - 4, 6 - bob);
    if (Math.floor(t * 3) % 2) rect(ctx, x + 4, 6, P, P, '#ffffff'); // sparkle
    const burnAfter = MENU[st.item].burnAfter;
    if (burnAfter !== null && st.timer > burnAfter * 0.5 && Math.floor(t * 6) % 2) {
      drawPixelText(ctx, '!', x + 9, 6, C.barLow);
    }
  } else if (st.status === 'burnt') {
    drawSprite(ctx, itemSprite('burnt'), x - 4, 6);
  }
}

function drawBin(ctx: CanvasRenderingContext2D, L: Layout) {
  const { x, y } = L.bin;
  shadow(ctx, x, y + 6, 9, 2);
  bevel(ctx, x - 8, y - 10, 16, 16, '#5a5a62');
  rect(ctx, x - 9, y - 11, 18, 2.5, '#7a7a84');
  rect(ctx, x - 9, y - 11, 18, P, '#a0a0aa');
  for (const dx of [-4, 0, 4]) {
    rect(ctx, x + dx - P, y - 7, 1, 11, '#3a3a42');
    rect(ctx, x + dx + P, y - 7, P, 11, '#7a7a84');
  }
}

// ---- Floor objects (y-sorted) ---------------------------------------------------

function drawTable(ctx: CanvasRenderingContext2D, x: number, y: number) {
  shadow(ctx, x, y + 10, 13, 2.5);
  rect(ctx, x - 2, y + 2, 4, 8, C.tableShade);
  rect(ctx, x - 1.5, y + 2, 1, 8, shade(C.tableShade, 0.3));
  rect(ctx, x - 6, y + 9, 12, 2, C.tableShade);
  ctx.fillStyle = C.outline;
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(C.tableTop, -0.3);
  ctx.beginPath();
  ctx.ellipse(x, y - 0.5, 13.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.tableTop;
  ctx.beginPath();
  ctx.ellipse(x, y - 1.5, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, x - 8, y - 4, 7, P, shade(C.tableTop, 0.3));
  // A little candle on each table
  rect(ctx, x + 6, y - 5, 1.5, 2.5, '#f2ead8');
  rect(ctx, x + 6.25, y - 6.5, 1, 1.5, C.fire2);
}

function patienceColor(frac: number) {
  return frac > 0.5 ? C.barGood : frac > 0.25 ? C.barMid : C.barLow;
}

function drawGuest(ctx: CanvasRenderingContext2D, g: Guest, t: number, talking: boolean) {
  const sprite = personSprite(g.character.id, g.character.look);
  const { w, h } = spriteSize(sprite);
  const walking = g.status === 'walkingIn' || g.status === 'leaving';
  const bob = walking ? (Math.floor(t * 8) % 2) * P * 2 : 0;
  const x = snap(g.pos.x - w / 2);
  const y = snap(g.pos.y - h + 4 - bob);
  shadow(ctx, g.pos.x, g.pos.y + 3.5, 6, 1.8);
  drawSprite(ctx, sprite, x, y, walking && g.status === 'leaving');

  if (talking) {
    bevel(ctx, x + w - 2, y - 6, 11, 7, C.bubble);
    const dots = 1 + (Math.floor(t * 3) % 3);
    for (let i = 0; i < dots; i++) rect(ctx, x + w + 0.5 + i * 2.5, y - 3, 1, 1, C.outline);
  }

  if (g.status === 'leaving' && g.angry) {
    drawPixelText(ctx, '!!', g.pos.x, y - 8, C.barLow);
    return;
  }

  const top = y - 4;
  if (g.status === 'waitingToOrder' || g.status === 'waitingForFood') {
    const frac = g.patience / g.maxPatience;
    bevel(ctx, g.pos.x - 10, top, 20, 3.5, '#1a1a1a');
    const col = patienceColor(frac);
    rect(ctx, g.pos.x - 9, top + 1, Math.max(0, 18 * frac), 1.5, col);
    rect(ctx, g.pos.x - 9, top + 1, Math.max(0, 18 * frac), P, shade(col, 0.4));

    if (g.status === 'waitingToOrder') {
      const b = (Math.floor(t * 3) % 2) * P * 2;
      bevel(ctx, g.pos.x - 6, top - 15 - b, 12, 14, C.bubble);
      drawPixelText(ctx, '!', g.pos.x, top - 13 - b, '#c03020', 2);
    } else {
      const n = g.order.length;
      // Order icons at double size so they read at a glance on small screens
      const bw = n * 17 + 3;
      const bx = snap(g.pos.x - bw / 2);
      bevel(ctx, bx, top - 21, bw, 20, C.bubble);
      g.order.forEach((id, i) => drawSprite(ctx, itemSprite(id), bx + 2 + i * 17, top - 19, false, 2));
    }
  }
}

function drawEatingFood(ctx: CanvasRenderingContext2D, L: Layout, g: Guest) {
  if (g.status !== 'eating') return;
  const tbl = L.tables[g.table];
  g.fullOrder.slice(0, 3).forEach((id, i) => drawSprite(ctx, itemSprite(id), tbl.x - 11 + i * 7, tbl.y - 9));
}

function drawInnkeeper(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  const k = s.innkeeper;
  const sprite = personSprite('innkeeper', INNKEEPER_LOOK, true);
  const { w, h } = spriteSize(sprite);
  const moving = k.queue.length > 0;
  const bob = moving ? (Math.floor(t * 10) % 2) * P * 2 : 0;
  const x = snap(k.pos.x - w / 2);
  const y = snap(k.pos.y - h + 4 - bob);
  shadow(ctx, k.pos.x, k.pos.y + 3.5, 6.5, 2);
  drawSprite(ctx, sprite, x, y, k.facing === -1);
  k.hands.forEach((id, i) => drawSprite(ctx, itemSprite(id), k.pos.x - 9 + i * 10, y - 9));
}

// ---- Lighting -------------------------------------------------------------------

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', `${alpha}`));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawLighting(ctx: CanvasRenderingContext2D, L: Layout, s: GameState, t: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flicker = 0.02 * Math.sin(t * 11);
  for (const cx of L.candles) glow(ctx, cx + 2, 16, 34, 'rgba(255,170,60,A)', 0.16 + flicker);
  for (const tb of L.tables) glow(ctx, tb.x + 7, tb.y - 6, 16, 'rgba(255,170,60,A)', 0.1 + flicker);
  const oven = s.stations.find((x) => x.id === 'oven');
  const ovenX = L.stations.find((x) => x.id === 'oven')!.x;
  if (oven?.status === 'cooking') glow(ctx, ovenX, 54, 48, 'rgba(255,120,30,A)', 0.22 + flicker);
  const pot = s.stations.find((x) => x.id === 'cauldron');
  const potX = L.stations.find((x) => x.id === 'cauldron')!.x;
  if (pot?.status === 'cooking') glow(ctx, potX, 52, 30, 'rgba(255,120,30,A)', 0.16 + flicker);
  for (const wx of L.windows) glow(ctx, wx + 10, 22, 30, 'rgba(80,110,200,A)', 0.07);
  ctx.restore();

  // Vignette: darker corners pull the eye to the middle of the room
  const inner = Math.min(L.width, L.height) * 0.45;
  const outer = Math.hypot(L.width, L.height) * 0.55;
  const v = ctx.createRadialGradient(L.width / 2, L.height / 2, inner, L.width / 2, L.height / 2, outer);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,2,0,0.22)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, L.width, L.height);
}


// ---- Overlays ------------------------------------------------------------------

export function targetRect(L: Layout, t: Target): Rect {
  if (t.kind === 'station') return L.stations.find((s) => s.id === t.id)!.hit;
  if (t.kind === 'table') return L.tables[t.index].hit;
  return L.bin.hit;
}

function drawQueueMarkers(ctx: CanvasRenderingContext2D, L: Layout, s: GameState) {
  s.innkeeper.queue.forEach((q, i) => {
    const r = targetRect(L, q);
    const x = r.x + r.w - 5;
    const y = r.y + 2;
    bevel(ctx, x - 3, y - 1, 7, 7, C.highlight);
    drawPixelText(ctx, `${i + 1}`, x + 0.5, y, '#5a2e10');
  });
}

export function render(ctx: CanvasRenderingContext2D, s: GameState, t: number, hover: Target | null) {
  const L = s.layout;
  ctx.setTransform(ART_SCALE, 0, 0, ART_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = false;
  drawWall(ctx, L);
  for (const wx of L.windows) drawWindow(ctx, wx, t);
  drawShelf(ctx, L);
  for (const cx of L.candles) drawCandle(ctx, cx, t);
  drawFloor(ctx, L);
  drawDoor(ctx, L);
  for (const st of s.stations) {
    if (st.id === 'oven') drawStation(ctx, L, s, st, t); // the hearth sits behind the counter
  }
  drawCounter(ctx, L);
  for (const st of s.stations) {
    if (st.id !== 'oven') drawStation(ctx, L, s, st, t);
  }
  drawBin(ctx, L);

  // Painter's order for everything standing on the floor.
  type Drawable = { y: number; draw: () => void };
  const items: Drawable[] = [];
  L.tables.forEach((tb) => items.push({ y: tb.y, draw: () => drawTable(ctx, tb.x, tb.y) }));
  for (const g of s.guests) {
    items.push({ y: g.pos.y - 0.5, draw: () => drawGuest(ctx, g, t, s.chatter?.guestUid === g.uid) });
    items.push({ y: L.tables[g.table].y + 0.1, draw: () => drawEatingFood(ctx, L, g) });
  }
  items.push({ y: s.innkeeper.pos.y, draw: () => drawInnkeeper(ctx, s, t) });
  items.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  drawLighting(ctx, L, s, t);

  if (hover) outlineRect(ctx, targetRect(L, hover), C.highlight);
  drawQueueMarkers(ctx, L, s);
  const hint = tutorialHint(s);
  if (hint?.target) drawArrow(ctx, targetRect(L, hint.target), t);
  for (const f of s.floaters) drawPixelText(ctx, f.text, f.x, f.y, f.color);

  if (s.phase === 'lastOrders') {
    ctx.fillStyle = 'rgba(10,10,40,0.18)';
    ctx.fillRect(0, 0, L.width, L.height);
  }
}

function allTargets(L: Layout): Target[] {
  return [
    ...L.stations.map((s) => ({ kind: 'station', id: s.id }) as Target),
    ...L.tables.map((_, index) => ({ kind: 'table', index }) as Target),
    { kind: 'bin' },
  ];
}

/** Which clickable thing is under a point in scene coordinates. */
export function hitTest(L: Layout, x: number, y: number): Target | null {
  return allTargets(L).find((t) => {
    const r = targetRect(L, t);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }) ?? null;
}
