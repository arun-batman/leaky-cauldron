// Pure game rules. No React, no canvas: easy to test and to move server-side later.

import { CHARACTERS, type Character } from './data/characters';
import { linesFor } from './data/lore';
import { MENU, itemsUnlockedOn, type ItemId, type StationId } from './data/menu';
import { LANDSCAPE, type Layout, type Point } from './layout';
import { tutorialStep } from './tutorial';

// ---- Tuning knobs -------------------------------------------------------------

// Pacing is deliberately gentle early on: day 1 is a warm-up with at most two
// guests at once and plenty of patience; each day adds a little pressure.
export const TUNING = {
  dayLength: 150, // seconds the doors are open each day
  startReputation: 60,
  maxReputation: 100,
  walkSpeed: 110, // innkeeper, px per second
  guestSpeed: 45,
  handsCapacity: 2,
  queueCapacity: 5,
  chatterDuration: 6, // seconds a guest's story stays on screen
  loreMemory: 12, // how many recent lines are kept out of rotation
  eatTime: 3,
  orderTakenPatienceBonus: 0.25, // fraction of max patience restored when you take the order
  reputationLost: 10,
  reputationServed: 3,
  reputationQuickBonus: 2, // when served with more than half patience left
  firstGuestDelay: 1.5,
  spawnInterval: (day: number) => Math.max(5, 15 - (day - 1) * 1.5),
  basePatience: (day: number) => Math.max(30, 65 - (day - 1) * 5),
  maxOrderSize: (day: number) => (day <= 2 ? 1 : day <= 4 ? 2 : 3),
  /** Most guests seated at once: 2 on day 1, then one more each day up to every table. */
  maxGuests: (day: number) => Math.min(5, day + 1),
};

// ---- State --------------------------------------------------------------------

export type Phase = 'open' | 'lastOrders' | 'dayEnd' | 'shutDown';
export type Held = ItemId;

export type Target =
  | { kind: 'station'; id: StationId }
  | { kind: 'table'; index: number }
  | { kind: 'bin' };

export interface StationState {
  id: StationId;
  item: ItemId;
  status: 'idle' | 'cooking' | 'ready' | 'burnt';
  /** Seconds into cooking, or seconds since ready. */
  timer: number;
}

export type GuestStatus = 'walkingIn' | 'waitingToOrder' | 'waitingForFood' | 'eating' | 'leaving';

export interface Guest {
  uid: number;
  character: Character;
  table: number;
  pos: Point;
  status: GuestStatus;
  order: ItemId[]; // still owed
  fullOrder: ItemId[];
  patience: number;
  maxPatience: number;
  eatTimer: number;
  angry: boolean;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
}

export interface DayStats {
  served: number;
  lost: number;
  gold: number;
  burnt: number;
}

export interface Chatter {
  guestUid: number;
  name: string;
  text: string;
  age: number;
}

export interface GameState {
  /** Which arrangement of the room is in use; can change mid-game on rotation. */
  layout: Layout;
  phase: Phase;
  day: number;
  clock: number; // seconds into the current day
  reputation: number;
  gold: number;
  totalServed: number;
  totalLost: number;
  today: DayStats;
  stations: StationState[];
  guests: Guest[];
  innkeeper: { pos: Point; hands: Held[]; queue: Target[]; facing: 1 | -1 };
  floaters: Floater[];
  log: string[];
  chatter: Chatter | null;
  /**
   * True during the guided first serve: one guest, no clock, no lost patience.
   * Cleared once that guest has paid or the player skips.
   */
  tutorial: boolean;
  /** Recently told lines, so guests do not repeat themselves. */
  recentLore: string[];
  spawnTimer: number;
  nextUid: number;
  rng: () => number;
}

// ---- Setup --------------------------------------------------------------------

/** Small seeded RNG so tests are repeatable. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function freshStations(layout: Layout): StationState[] {
  return layout.stations.map((s) => {
    const item = (Object.values(MENU).find((m) => m.station === s.id)!).id;
    return { id: s.id, item, status: 'idle', timer: 0 };
  });
}

const emptyDay = (): DayStats => ({ served: 0, lost: 0, gold: 0, burnt: 0 });

export interface GameOptions {
  /** Start with the guided first serve. */
  tutorial?: boolean;
}

export function createGame(seed = Date.now(), layout: Layout = LANDSCAPE, options: GameOptions = {}): GameState {
  const s: GameState = {
    layout,
    phase: 'open',
    day: 1,
    clock: 0,
    reputation: TUNING.startReputation,
    gold: 0,
    totalServed: 0,
    totalLost: 0,
    today: emptyDay(),
    stations: freshStations(layout),
    guests: [],
    innkeeper: { pos: { ...layout.innkeeperStart }, hands: [], queue: [], facing: 1 },
    floaters: [],
    log: [],
    chatter: null,
    tutorial: false,
    recentLore: [],
    spawnTimer: TUNING.firstGuestDelay,
    nextUid: 1,
    rng: mulberry32(seed),
  };
  if (options.tutorial) {
    s.tutorial = true;
    spawnGuest(s, ['butterbeer'], 0); // a top-row table, clear of the coach banner
  }
  return s;
}

/** End the guided first serve and open the doors properly. */
export function endTutorial(s: GameState): void {
  if (!s.tutorial) return;
  s.tutorial = false;
  s.clock = 0;
  s.spawnTimer = TUNING.firstGuestDelay;
}

export function startNextDay(s: GameState): void {
  s.day += 1;
  s.phase = 'open';
  s.clock = 0;
  s.today = emptyDay();
  s.stations = freshStations(s.layout);
  s.guests = [];
  s.innkeeper = { pos: { ...s.layout.innkeeperStart }, hands: [], queue: [], facing: 1 };
  s.floaters = [];
  s.chatter = null;
  s.spawnTimer = TUNING.firstGuestDelay;
}

export function isUnlocked(s: GameState, item: ItemId): boolean {
  return MENU[item].unlockDay <= s.day;
}

// ---- Player input -------------------------------------------------------------

function sameTarget(a: Target, b: Target): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'station' && b.kind === 'station') return a.id === b.id;
  if (a.kind === 'table' && b.kind === 'table') return a.index === b.index;
  return true;
}

/** Queue a walk-and-act. Returns false if the queue is full or the target is pointless. */
export function queueTarget(s: GameState, t: Target): boolean {
  if (s.phase !== 'open' && s.phase !== 'lastOrders') return false;
  const q = s.innkeeper.queue;
  if (q.length >= TUNING.queueCapacity) return false;
  if (q.length > 0 && sameTarget(q[q.length - 1], t)) return false;
  if (t.kind === 'station' && !isUnlocked(s, stationState(s, t.id).item)) return false;
  q.push(t);
  return true;
}

function stationState(s: GameState, id: StationId): StationState {
  return s.stations.find((st) => st.id === id)!;
}

function accessPoint(layout: Layout, t: Target): Point {
  if (t.kind === 'station') return layout.stations.find((st) => st.id === t.id)!.access;
  if (t.kind === 'table') return layout.tables[t.index].access;
  return layout.bin.access;
}

/**
 * Switch to another arrangement of the room (for example when a phone is
 * rotated). Everything the player cares about is kept: guests, orders,
 * patience, stations, hands and queued actions. Only positions move:
 * seated guests to their table's seat, walkers to the door, the innkeeper
 * to where they were heading, or the starting spot.
 */
export function setLayout(s: GameState, layout: Layout): void {
  if (s.layout === layout) return;
  if (layout.tables.length !== s.layout.tables.length) throw new Error('Layouts must have the same tables');
  s.layout = layout;
  for (const g of s.guests) {
    const seat = layout.tables[g.table].seat;
    g.pos = g.status === 'walkingIn' || g.status === 'leaving' ? { ...layout.door } : { ...seat };
  }
  const k = s.innkeeper;
  k.pos = { ...(k.queue.length > 0 ? accessPoint(layout, k.queue[0]) : layout.innkeeperStart) };
  s.floaters = [];
}

/**
 * The guest at a table shares a bit of story trivia. Talking costs no time;
 * it is flavour. Returns the line, or null if nobody is seated there.
 */
export function guestTalks(s: GameState, tableIndex: number): string | null {
  const g = s.guests.find((x) => x.table === tableIndex && x.status !== 'leaving' && x.status !== 'walkingIn');
  if (!g) return null;
  const all = linesFor(g.character.id);
  if (all.length === 0) return null;
  const fresh = all.filter((l) => !s.recentLore.includes(l.text));
  const pool = fresh.length > 0 ? fresh : all;
  const line = pool[Math.floor(s.rng() * pool.length)].text;
  s.recentLore.push(line);
  if (s.recentLore.length > TUNING.loreMemory) s.recentLore.shift();
  s.chatter = { guestUid: g.uid, name: g.character.name, text: line, age: 0 };
  return line;
}

// ---- Simulation ---------------------------------------------------------------

function moveToward(p: Point, goal: Point, dist: number): boolean {
  const dx = goal.x - p.x;
  const dy = goal.y - p.y;
  const len = Math.hypot(dx, dy);
  if (len <= dist) {
    p.x = goal.x;
    p.y = goal.y;
    return true;
  }
  p.x += (dx / len) * dist;
  p.y += (dy / len) * dist;
  return false;
}

function float(s: GameState, x: number, y: number, text: string, color: string) {
  s.floaters.push({ x, y, text, color, age: 0 });
}

function say(s: GameState, line: string) {
  s.log.unshift(line);
  if (s.log.length > 4) s.log.length = 4;
}

function changeReputation(s: GameState, delta: number) {
  s.reputation = Math.max(0, Math.min(TUNING.maxReputation, s.reputation + delta));
}

function act(s: GameState, t: Target) {
  const k = s.innkeeper;
  if (t.kind === 'station') {
    const st = stationState(s, t.id);
    if (st.status === 'idle') {
      st.status = 'cooking';
      st.timer = 0;
    } else if (st.status === 'ready' && k.hands.length < TUNING.handsCapacity) {
      k.hands.push(st.item);
      st.status = 'idle';
      st.timer = 0;
    } else if (st.status === 'burnt') {
      st.status = 'idle';
      st.timer = 0;
    }
  } else if (t.kind === 'bin') {
    k.hands = [];
  } else {
    const g = s.guests.find((x) => x.table === t.index && x.status !== 'leaving');
    if (!g) return;
    if (g.status === 'waitingToOrder') {
      g.status = 'waitingForFood';
      g.patience = Math.min(g.maxPatience, g.patience + g.maxPatience * TUNING.orderTakenPatienceBonus);
    } else if (g.status === 'waitingForFood') {
      for (let i = k.hands.length - 1; i >= 0; i--) {
        const idx = g.order.indexOf(k.hands[i]);
        if (idx >= 0) {
          g.order.splice(idx, 1);
          k.hands.splice(i, 1);
        }
      }
      if (g.order.length === 0) {
        g.status = 'eating';
        g.eatTimer = TUNING.eatTime;
      }
    }
  }
}

function pickOrder(s: GameState, c: Character): ItemId[] {
  const unlocked = itemsUnlockedOn(s.day);
  const size = 1 + Math.floor(s.rng() * TUNING.maxOrderSize(s.day));
  const order: ItemId[] = [];
  for (let i = 0; i < size; i++) {
    const fav = unlocked.includes(c.favourite) && s.rng() < 0.4;
    order.push(fav ? c.favourite : unlocked[Math.floor(s.rng() * unlocked.length)]);
  }
  return order;
}

function spawnGuest(s: GameState, fixedOrder?: ItemId[], fixedTable?: number) {
  if (s.guests.filter((g) => g.status !== 'leaving').length >= TUNING.maxGuests(s.day)) return;
  const taken = new Set(s.guests.map((g) => g.table));
  const free = s.layout.tables.map((_, i) => i).filter((i) => !taken.has(i));
  if (free.length === 0) return;
  const present = new Set(s.guests.map((g) => g.character.id));
  const pool = CHARACTERS.filter((c) => !present.has(c.id));
  if (pool.length === 0) return;
  const character = pool[Math.floor(s.rng() * pool.length)];
  const tableIdx = fixedTable ?? free[Math.floor(s.rng() * free.length)];
  const order = fixedOrder ?? pickOrder(s, character);
  const maxPatience = TUNING.basePatience(s.day) * character.patience * (1 + 0.25 * (order.length - 1));
  s.guests.push({
    uid: s.nextUid++,
    character,
    table: tableIdx,
    pos: { ...s.layout.door },
    status: 'walkingIn',
    order: [...order],
    fullOrder: order,
    patience: maxPatience,
    maxPatience,
    eatTimer: 0,
    angry: false,
  });
}

function guestPays(s: GameState, g: Guest) {
  const base = g.fullOrder.reduce((sum, id) => sum + MENU[id].price, 0);
  const frac = g.patience / g.maxPatience;
  const tip = Math.round(base * 0.5 * frac * g.character.generosity);
  const total = base + tip;
  s.gold += total;
  s.today.gold += total;
  s.today.served += 1;
  s.totalServed += 1;
  changeReputation(s, TUNING.reputationServed + (frac > 0.5 ? TUNING.reputationQuickBonus : 0));
  float(s, g.pos.x, g.pos.y - 30, `+${total}g`, '#ffd84a');
}

function guestStormsOut(s: GameState, g: Guest) {
  g.status = 'leaving';
  g.angry = true;
  s.today.lost += 1;
  s.totalLost += 1;
  changeReputation(s, -TUNING.reputationLost);
  float(s, g.pos.x, g.pos.y - 30, `-${TUNING.reputationLost}`, '#ff5a4a');
  say(s, `${g.character.name} stormed out: "${g.character.complaint}"`);
}

export function update(s: GameState, dt: number): void {
  if (s.phase === 'dayEnd' || s.phase === 'shutDown') return;

  // During the tutorial time stands still: no clock, no arrivals, no lost patience.
  if (!s.tutorial) s.clock += dt;

  // Day timing and arrivals.
  if (s.phase === 'open' && !s.tutorial) {
    if (s.clock >= TUNING.dayLength) {
      s.phase = 'lastOrders';
      say(s, 'Last orders! The door is closed for the night.');
    } else {
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        spawnGuest(s);
        s.spawnTimer = TUNING.spawnInterval(s.day) * (0.7 + s.rng() * 0.6);
      }
    }
  }

  // Stations cook on their own.
  for (const st of s.stations) {
    if (st.status === 'cooking') {
      st.timer += dt;
      if (st.timer >= MENU[st.item].prepTime) {
        st.status = 'ready';
        st.timer = 0;
      }
    } else if (st.status === 'ready') {
      st.timer += dt;
      const burnAfter = MENU[st.item].burnAfter;
      if (burnAfter !== null && st.timer >= burnAfter) {
        st.status = 'burnt';
        s.today.burnt += 1;
        say(s, `The ${MENU[st.item].name} burnt!`);
      }
    }
  }

  // Innkeeper walks the queue.
  const k = s.innkeeper;
  if (k.queue.length > 0) {
    const goal = accessPoint(s.layout, k.queue[0]);
    if (goal.x !== k.pos.x) k.facing = goal.x > k.pos.x ? 1 : -1;
    if (moveToward(k.pos, goal, TUNING.walkSpeed * dt)) {
      act(s, k.queue.shift()!);
    }
  }

  // Guests.
  for (const g of s.guests) {
    switch (g.status) {
      case 'walkingIn':
        if (moveToward(g.pos, s.layout.tables[g.table].seat, TUNING.guestSpeed * dt)) g.status = 'waitingToOrder';
        break;
      case 'waitingToOrder':
      case 'waitingForFood':
        if (s.tutorial) break;
        g.patience -= dt;
        if (g.patience <= 0) {
          g.patience = 0;
          guestStormsOut(s, g);
        }
        break;
      case 'eating':
        g.eatTimer -= dt;
        if (g.eatTimer <= 0) {
          guestPays(s, g);
          g.status = 'leaving';
        }
        break;
      case 'leaving':
        moveToward(g.pos, s.layout.door, TUNING.guestSpeed * 1.3 * dt);
        break;
    }
  }
  const door = s.layout.door;
  s.guests = s.guests.filter((g) => !(g.status === 'leaving' && g.pos.x === door.x && g.pos.y === door.y));

  // Floating numbers.
  for (const f of s.floaters) {
    f.age += dt;
    f.y -= 12 * dt;
  }
  s.floaters = s.floaters.filter((f) => f.age < 1.5);

  if (s.chatter) {
    s.chatter.age += dt;
    const speaker = s.guests.find((g) => g.uid === s.chatter!.guestUid);
    if (s.chatter.age > TUNING.chatterDuration || !speaker) s.chatter = null;
  }

  if (s.tutorial && tutorialStep(s) === null) endTutorial(s);

  // Win / lose.
  if (s.reputation <= 0) {
    s.phase = 'shutDown';
    say(s, 'The Ministry has closed the pub. Reputation hit zero.');
    return;
  }
  if (s.phase === 'lastOrders' && s.guests.length === 0) {
    s.phase = 'dayEnd';
  }
}
