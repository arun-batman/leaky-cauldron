// Draws the pub at 320x200. Everything is solid-colour rectangles or baked sprites.

import { INNKEEPER_LOOK } from './data/characters';
import { MENU } from './data/menu';
import { isUnlocked, type GameState, type Guest, type StationState, type Target } from './engine';
import {
  BIN, COUNTER_BOTTOM, COUNTER_TOP, SCREEN_H, SCREEN_W, STATIONS, TABLES, WALL_BOTTOM, type Rect,
} from './layout';
import { drawPixelText, itemSprite, personSprite } from './sprites';

const C = {
  outline: '#140c10',
  brick: '#5a2e24',
  brickDark: '#43211a',
  mortar: '#2e1712',
  beam: '#3a2414',
  beamLight: '#5a3a20',
  floor: '#6e4a2c',
  floorDark: '#5a3a22',
  floorLine: '#3e2614',
  counter: '#7a4a26',
  counterTop: '#a86a38',
  counterShade: '#4a2a14',
  window: '#1a2a5a',
  windowLight: '#3a5aa0',
  stone: '#6a6670',
  stoneDark: '#45424a',
  fire1: '#ff7a1a',
  fire2: '#ffd84a',
  table: '#8a5a30',
  tableTop: '#b07840',
  tableShade: '#4a2e18',
  barGood: '#5ad05a',
  barMid: '#f0c040',
  barLow: '#e04a3a',
  bubble: '#f2ead8',
  highlight: '#ffe890',
};

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function outlineRect(ctx: CanvasRenderingContext2D, r: Rect, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(r.x) + 0.5, Math.round(r.y) + 0.5, r.w - 1, r.h - 1);
}

// ---- Room ---------------------------------------------------------------------

function drawRoom(ctx: CanvasRenderingContext2D, t: number) {
  // Brick wall
  rect(ctx, 0, 0, SCREEN_W, WALL_BOTTOM, C.mortar);
  for (let row = 0; row < 8; row++) {
    const y = row * 7;
    const offset = row % 2 ? 6 : 0;
    for (let x = -offset; x < SCREEN_W; x += 12) {
      rect(ctx, x + 1, y + 1, 10, 5, (x + row * 7) % 36 === 0 ? C.brickDark : C.brick);
    }
  }
  // Ceiling beam and posts
  rect(ctx, 0, 0, SCREEN_W, 5, C.beam);
  rect(ctx, 0, 4, SCREEN_W, 1, C.beamLight);
  for (const x of [0, 136, 314]) rect(ctx, x, 0, 6, WALL_BOTTOM, C.beam);

  // Windows (night outside)
  for (const wx of [78, 270]) {
    rect(ctx, wx - 1, 9, 22, 22, C.beam);
    rect(ctx, wx, 10, 20, 20, C.window);
    rect(ctx, wx + 2, 12, 6, 6, C.windowLight);
    rect(ctx, wx + 9, 10, 2, 20, C.beam);
    rect(ctx, wx, 19, 20, 2, C.beam);
  }

  // Shelf with bottles
  rect(ctx, 8, 34, 60, 3, C.beamLight);
  const bottleColors = ['#3a8a4a', '#8a2a4a', '#2a5a9a', '#c0a030', '#6a3a8a'];
  for (let i = 0; i < 9; i++) {
    const bx = 12 + i * 6;
    rect(ctx, bx, 26, 4, 8, bottleColors[i % bottleColors.length]);
    rect(ctx, bx + 1, 23, 2, 3, bottleColors[(i + 2) % bottleColors.length]);
  }

  // Candle sconces with flicker
  for (const cx of [130, 196]) {
    rect(ctx, cx, 24, 4, 2, '#9a8a6a');
    rect(ctx, cx + 1, 18, 2, 6, '#f2ead8');
    const f = Math.sin(t * 13 + cx) > 0 ? 1 : 0;
    rect(ctx, cx + 1, 15 - f, 2, 3 + f, C.fire1);
    rect(ctx, cx + 1, 16, 1, 2, C.fire2);
  }

  // Floor planks
  rect(ctx, 0, COUNTER_BOTTOM, SCREEN_W, SCREEN_H - COUNTER_BOTTOM, C.floor);
  for (let y = COUNTER_BOTTOM; y < SCREEN_H; y += 8) {
    rect(ctx, 0, y, SCREEN_W, 1, C.floorLine);
    const off = ((y / 8) % 3) * 22;
    for (let x = off; x < SCREEN_W; x += 66) rect(ctx, x, y + 1, 1, 7, C.floorLine);
    if ((y / 8) % 2) rect(ctx, 0, y + 6, SCREEN_W, 1, C.floorDark);
  }

  // Door on the left
  rect(ctx, 0, 130, 10, 44, C.beam);
  rect(ctx, 0, 132, 8, 40, '#4a2a14');
  rect(ctx, 5, 152, 2, 2, C.fire2);
}

function drawCounter(ctx: CanvasRenderingContext2D) {
  rect(ctx, 20, COUNTER_TOP, 248, 4, C.counterTop);
  rect(ctx, 20, COUNTER_TOP + 4, 248, COUNTER_BOTTOM - COUNTER_TOP - 4, C.counter);
  rect(ctx, 20, COUNTER_BOTTOM - 2, 248, 2, C.counterShade);
  for (let x = 30; x < 268; x += 24) rect(ctx, x, COUNTER_TOP + 6, 1, 10, C.counterShade);
}

// ---- Stations -----------------------------------------------------------------

function drawStationBody(ctx: CanvasRenderingContext2D, st: StationState, x: number, t: number) {
  const cooking = st.status === 'cooking';
  switch (st.id) {
    case 'tap': {
      // Barrel on its side
      rect(ctx, x - 12, 34, 24, 22, C.outline);
      rect(ctx, x - 11, 35, 22, 20, '#8a5a2a');
      rect(ctx, x - 11, 38, 22, 2, '#4a4a52');
      rect(ctx, x - 11, 50, 22, 2, '#4a4a52');
      rect(ctx, x - 3, 41, 6, 6, '#6a4220');
      rect(ctx, x - 1, 47, 2, 6, '#c0a040');
      if (cooking) rect(ctx, x - 1, 53 + (Math.floor(t * 10) % 3), 1, 2, '#e0a03a');
      break;
    }
    case 'jug': {
      // Giant pumpkin with a spigot
      rect(ctx, x - 12, 38, 24, 18, C.outline);
      rect(ctx, x - 11, 39, 22, 16, '#e07a1a');
      rect(ctx, x - 5, 39, 2, 16, '#b85a10');
      rect(ctx, x + 3, 39, 2, 16, '#b85a10');
      rect(ctx, x - 1, 34, 3, 5, '#3a6a2a');
      rect(ctx, x + 10, 48, 4, 2, '#c0a040');
      if (cooking) rect(ctx, x + 13, 50 + (Math.floor(t * 10) % 3), 1, 2, '#ff9a2a');
      break;
    }
    case 'cauldron': {
      // Fire under a cauldron
      const f = Math.floor(t * 8) % 2;
      if (cooking) {
        rect(ctx, x - 8, 52 - f, 16, 4 + f, C.fire1);
        rect(ctx, x - 4, 53, 8, 3, C.fire2);
      }
      rect(ctx, x - 13, 36, 26, 18, C.outline);
      rect(ctx, x - 12, 37, 24, 16, '#2a2a30');
      rect(ctx, x - 12, 37, 24, 3, '#3e3e48');
      rect(ctx, x - 10, 35, 20, 3, '#5a8a3a');
      if (cooking) {
        const b = Math.floor(t * 6) % 3;
        rect(ctx, x - 6 + b * 4, 32 - b, 2, 2, '#8ac05a');
      }
      break;
    }
    case 'oven': {
      // Stone hearth built into the wall
      rect(ctx, x - 16, 22, 32, 36, C.stoneDark);
      for (let y = 22; y < 58; y += 6) {
        for (let xx = x - 16 + ((y / 6) % 2) * 4; xx < x + 16; xx += 8) rect(ctx, xx, y, 7, 5, C.stone);
      }
      rect(ctx, x - 9, 36, 18, 22, C.outline);
      const glow = cooking ? (Math.floor(t * 8) % 2 ? C.fire1 : C.fire2) : '#2a1a14';
      rect(ctx, x - 8, 38, 16, 20, '#1a0e0a');
      rect(ctx, x - 7, 52, 14, 6, glow);
      break;
    }
  }
}

function drawStation(ctx: CanvasRenderingContext2D, s: GameState, st: StationState, t: number) {
  const spot = STATIONS.find((p) => p.id === st.id)!;
  const x = spot.x;
  drawStationBody(ctx, st, x, t);

  if (!isUnlocked(s, st.item)) {
    ctx.fillStyle = 'rgba(10,6,8,0.65)';
    ctx.fillRect(x - 16, 22, 32, 40);
    drawPixelText(ctx, `${MENU[st.item].unlockDay}`, x, 40, '#a09080');
    return;
  }

  // Label icon on the counter front
  ctx.drawImage(itemSprite(st.item), x - 4, COUNTER_TOP + 7);

  if (st.status === 'cooking') {
    const p = st.timer / MENU[st.item].prepTime;
    rect(ctx, x - 10, 18, 20, 4, C.outline);
    rect(ctx, x - 9, 19, Math.round(18 * p), 2, C.barGood);
  } else if (st.status === 'ready') {
    const bob = Math.floor(t * 4) % 2;
    ctx.drawImage(itemSprite(st.item), x - 4, 10 - bob);
    const burnAfter = MENU[st.item].burnAfter;
    if (burnAfter !== null && st.timer > burnAfter * 0.5) {
      // Warning: about to burn
      if (Math.floor(t * 6) % 2) drawPixelText(ctx, '!', x + 8, 10, C.barLow);
    }
  } else if (st.status === 'burnt') {
    ctx.drawImage(itemSprite('burnt'), x - 4, 10);
  }
}

function drawBin(ctx: CanvasRenderingContext2D) {
  const { x, y } = BIN;
  rect(ctx, x - 8, y - 10, 16, 16, C.outline);
  rect(ctx, x - 7, y - 9, 14, 14, '#5a5a62');
  rect(ctx, x - 7, y - 9, 14, 2, '#7a7a84');
  rect(ctx, x - 5, y - 5, 1, 8, '#3a3a42');
  rect(ctx, x, y - 5, 1, 8, '#3a3a42');
  rect(ctx, x + 4, y - 5, 1, 8, '#3a3a42');
}

// ---- Floor objects (y-sorted) ---------------------------------------------------

function drawTable(ctx: CanvasRenderingContext2D, x: number, y: number) {
  rect(ctx, x - 13, y - 6, 26, 10, C.outline);
  rect(ctx, x - 12, y - 5, 24, 6, C.tableTop);
  rect(ctx, x - 12, y + 1, 24, 2, C.tableShade);
  rect(ctx, x - 2, y + 3, 4, 7, C.table);
  rect(ctx, x - 6, y + 9, 12, 2, C.tableShade);
}

function patienceColor(frac: number) {
  return frac > 0.5 ? C.barGood : frac > 0.25 ? C.barMid : C.barLow;
}

function drawGuest(ctx: CanvasRenderingContext2D, g: Guest, t: number, talking: boolean) {
  const sprite = personSprite(g.character.id, g.character.look);
  const walking = g.status === 'walkingIn' || g.status === 'leaving';
  const bob = walking ? Math.floor(t * 8) % 2 : 0;
  const x = Math.round(g.pos.x - sprite.width / 2);
  const y = Math.round(g.pos.y - sprite.height + 4 - bob);
  ctx.drawImage(sprite, x, y);

  if (talking) {
    rect(ctx, x + sprite.width - 2, y - 6, 11, 7, C.outline);
    rect(ctx, x + sprite.width - 1, y - 5, 9, 5, C.bubble);
    const dots = 1 + (Math.floor(t * 3) % 3);
    for (let i = 0; i < dots; i++) rect(ctx, x + sprite.width + 1 + i * 2, y - 3, 1, 1, C.outline);
  }

  if (g.status === 'leaving' && g.angry) {
    drawPixelText(ctx, '!!', g.pos.x, y - 8, C.barLow);
    return;
  }

  const top = y - 4;
  if (g.status === 'waitingToOrder' || g.status === 'waitingForFood') {
    // Patience bar
    const frac = g.patience / g.maxPatience;
    rect(ctx, g.pos.x - 9, top, 18, 3, C.outline);
    rect(ctx, g.pos.x - 8, top + 1, Math.max(0, Math.round(16 * frac)), 1, patienceColor(frac));

    // Speech bubble
    if (g.status === 'waitingToOrder') {
      const b = Math.floor(t * 3) % 2;
      rect(ctx, g.pos.x - 5, top - 11 - b, 10, 9, C.outline);
      rect(ctx, g.pos.x - 4, top - 10 - b, 8, 7, C.bubble);
      drawPixelText(ctx, '!', g.pos.x, top - 9 - b, '#c03020');
    } else {
      const n = g.order.length;
      const w = n * 9 + 3;
      const bx = Math.round(g.pos.x - w / 2);
      rect(ctx, bx, top - 13, w, 12, C.outline);
      rect(ctx, bx + 1, top - 12, w - 2, 10, C.bubble);
      g.order.forEach((id, i) => ctx.drawImage(itemSprite(id), bx + 2 + i * 9, top - 11));
    }
  }
}

function drawEatingFood(ctx: CanvasRenderingContext2D, g: Guest) {
  if (g.status !== 'eating') return;
  const tbl = TABLES[g.table];
  g.fullOrder.slice(0, 3).forEach((id, i) => ctx.drawImage(itemSprite(id), tbl.x - 11 + i * 8, tbl.y - 10));
}

function drawInnkeeper(ctx: CanvasRenderingContext2D, s: GameState, t: number) {
  const k = s.innkeeper;
  const sprite = personSprite('innkeeper', INNKEEPER_LOOK, true);
  const moving = k.queue.length > 0;
  const bob = moving ? Math.floor(t * 10) % 2 : 0;
  const x = Math.round(k.pos.x - sprite.width / 2);
  const y = Math.round(k.pos.y - sprite.height + 4 - bob);
  if (k.facing === -1) {
    ctx.save();
    ctx.translate(x + sprite.width, y);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(sprite, x, y);
  }
  k.hands.forEach((id, i) => ctx.drawImage(itemSprite(id), Math.round(k.pos.x - 9 + i * 10), y - 9));
}

// ---- Overlays ------------------------------------------------------------------

export function targetRect(t: Target): Rect {
  if (t.kind === 'station') return STATIONS.find((s) => s.id === t.id)!.hit;
  if (t.kind === 'table') return TABLES[t.index].hit;
  return BIN.hit;
}

function drawQueueMarkers(ctx: CanvasRenderingContext2D, s: GameState) {
  s.innkeeper.queue.forEach((q, i) => {
    const r = targetRect(q);
    const x = r.x + r.w - 5;
    const y = r.y + 2;
    rect(ctx, x - 3, y - 1, 7, 7, C.outline);
    rect(ctx, x - 2, y, 5, 5, C.highlight);
    drawPixelText(ctx, `${i + 1}`, x + 0.5, y, '#5a2e10');
  });
}

export function render(ctx: CanvasRenderingContext2D, s: GameState, t: number, hover: Target | null) {
  ctx.imageSmoothingEnabled = false;
  drawRoom(ctx, t);
  for (const st of s.stations) {
    if (st.id === 'oven') drawStation(ctx, s, st, t); // the hearth sits behind the counter
  }
  drawCounter(ctx);
  for (const st of s.stations) {
    if (st.id !== 'oven') drawStation(ctx, s, st, t);
  }
  drawBin(ctx);

  // Painter's order for everything standing on the floor.
  type Drawable = { y: number; draw: () => void };
  const items: Drawable[] = [];
  TABLES.forEach((tb) => items.push({ y: tb.y, draw: () => drawTable(ctx, tb.x, tb.y) }));
  for (const g of s.guests) {
    items.push({ y: g.pos.y - 0.5, draw: () => drawGuest(ctx, g, t, s.chatter?.guestUid === g.uid) });
    items.push({ y: TABLES[g.table].y + 0.1, draw: () => drawEatingFood(ctx, g) });
  }
  items.push({ y: s.innkeeper.pos.y, draw: () => drawInnkeeper(ctx, s, t) });
  items.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  if (hover) outlineRect(ctx, targetRect(hover), C.highlight);
  drawQueueMarkers(ctx, s);

  for (const f of s.floaters) drawPixelText(ctx, f.text, f.x, f.y, f.color);

  if (s.phase === 'lastOrders') {
    ctx.fillStyle = 'rgba(10,10,40,0.18)';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }
}

const ALL_TARGETS: Target[] = [
  ...STATIONS.map((s) => ({ kind: 'station', id: s.id }) as Target),
  ...TABLES.map((_, index) => ({ kind: 'table', index }) as Target),
  { kind: 'bin' },
];

/** Which clickable thing is under a point in scene coordinates. */
export function hitTest(x: number, y: number): Target | null {
  return ALL_TARGETS.find((t) => {
    const r = targetRect(t);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }) ?? null;
}
