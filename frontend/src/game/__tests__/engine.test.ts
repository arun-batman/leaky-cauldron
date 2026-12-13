import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../data/characters';
import { LORE, linesFor } from '../data/lore';
import { MENU, type ItemId } from '../data/menu';
import {
  TUNING, createGame, guestTalks, queueTarget, setLayout, startNextDay, update, type GameState, type Guest,
} from '../engine';
import { LANDSCAPE, PORTRAIT, type Layout, type Rect } from '../layout';

const TABLES = LANDSCAPE.tables;
const STATIONS = LANDSCAPE.stations;

/** Run the simulation in small steps, like the real frame loop. */
function run(s: GameState, seconds: number, step = 1 / 30) {
  for (let t = 0; t < seconds; t += step) update(s, step);
}

/** Put a seated guest at a table with a known order, skipping the walk in. */
function seatGuest(s: GameState, table: number, order: ItemId[], patience = 30): Guest {
  const g: Guest = {
    uid: s.nextUid++, character: CHARACTERS[0], table, pos: { ...TABLES[table].seat },
    status: 'waitingToOrder', order: [...order], fullOrder: [...order],
    patience, maxPatience: patience, eatTimer: 0, angry: false,
  };
  s.guests.push(g);
  return g;
}

function quietGame(): GameState {
  const s = createGame(42);
  s.spawnTimer = Number.POSITIVE_INFINITY; // no random arrivals unless a test wants them
  return s;
}

describe('arrivals', () => {
  it('seats a guest at a free table who then waits to order', () => {
    const s = createGame(1);
    run(s, TUNING.firstGuestDelay + 6);
    expect(s.guests.length).toBeGreaterThan(0);
    expect(s.guests[0].status).toBe('waitingToOrder');
    expect(s.guests[0].pos).toEqual(TABLES[s.guests[0].table].seat);
  });

  it('only orders items unlocked for the day', () => {
    const s = createGame(7);
    run(s, 100);
    const ordered = s.guests.flatMap((g) => g.fullOrder);
    for (const id of ordered) expect(MENU[id].unlockDay).toBeLessThanOrEqual(1);
  });

  it('never seats two guests at one table or the same character twice', () => {
    const s = createGame(3);
    for (let i = 0; i < 60; i++) {
      run(s, 1);
      const tables = s.guests.map((g) => g.table);
      const who = s.guests.map((g) => g.character.id);
      expect(new Set(tables).size).toBe(tables.length);
      expect(new Set(who).size).toBe(who.length);
    }
  });
});

describe('serving', () => {
  it('takes an order, cooks, picks up and serves, then the guest pays and leaves', () => {
    const s = quietGame();
    const g = seatGuest(s, 0, ['butterbeer']);
    queueTarget(s, { kind: 'table', index: 0 });
    run(s, 3);
    expect(g.status).toBe('waitingForFood');

    queueTarget(s, { kind: 'station', id: 'tap' });
    run(s, 2 + MENU.butterbeer.prepTime);
    expect(s.stations.find((x) => x.id === 'tap')!.status).toBe('ready');

    queueTarget(s, { kind: 'station', id: 'tap' });
    run(s, 0.5);
    expect(s.innkeeper.hands).toEqual(['butterbeer']);

    const repBefore = s.reputation;
    queueTarget(s, { kind: 'table', index: 0 });
    run(s, 2);
    expect(g.status).toBe('eating');
    run(s, TUNING.eatTime + 0.1);
    expect(s.gold).toBeGreaterThanOrEqual(MENU.butterbeer.price);
    expect(s.today.served).toBe(1);
    expect(s.reputation).toBeGreaterThan(repBefore);
  });

  it('carries at most two items', () => {
    const s = quietGame();
    s.innkeeper.hands = ['butterbeer', 'stew'];
    s.stations.find((x) => x.id === 'tap')!.status = 'ready';
    queueTarget(s, { kind: 'station', id: 'tap' });
    run(s, 2);
    expect(s.innkeeper.hands).toHaveLength(2);
    expect(s.stations.find((x) => x.id === 'tap')!.status).toBe('ready');
  });

  it('only hands over items the guest actually ordered', () => {
    const s = quietGame();
    const g = seatGuest(s, 1, ['stew']);
    g.status = 'waitingForFood';
    s.innkeeper.hands = ['butterbeer'];
    queueTarget(s, { kind: 'table', index: 1 });
    run(s, 2);
    expect(s.innkeeper.hands).toEqual(['butterbeer']);
    expect(g.order).toEqual(['stew']);
  });

  it('empties your hands at the bin', () => {
    const s = quietGame();
    s.innkeeper.hands = ['stew'];
    queueTarget(s, { kind: 'bin' });
    run(s, 3);
    expect(s.innkeeper.hands).toEqual([]);
  });
});

describe('stations', () => {
  it('burns food left on the cauldron and lets you scrape it off', () => {
    const s = quietGame();
    const st = s.stations.find((x) => x.id === 'cauldron')!;
    st.status = 'ready';
    run(s, MENU.stew.burnAfter! + 0.1);
    expect(st.status).toBe('burnt');
    expect(s.today.burnt).toBe(1);
    queueTarget(s, { kind: 'station', id: 'cauldron' });
    run(s, 2);
    expect(st.status).toBe('idle');
  });

  it('never burns drinks', () => {
    const s = quietGame();
    const st = s.stations.find((x) => x.id === 'tap')!;
    st.status = 'ready';
    run(s, 60);
    expect(st.status).toBe('ready');
  });

  it('refuses stations that are still locked', () => {
    const s = quietGame();
    expect(queueTarget(s, { kind: 'station', id: 'oven' })).toBe(false);
    s.day = MENU.pie.unlockDay;
    expect(queueTarget(s, { kind: 'station', id: 'oven' })).toBe(true);
  });

  it('has one station for every menu item', () => {
    const stationIds = STATIONS.map((x: { id: string }) => x.id).sort();
    const fromMenu = Object.values(MENU).map((m) => m.station).sort();
    expect(stationIds).toEqual(fromMenu);
  });
});

describe('queue', () => {
  it('caps the number of queued actions and ignores double clicks', () => {
    const s = quietGame();
    expect(queueTarget(s, { kind: 'bin' })).toBe(true);
    expect(queueTarget(s, { kind: 'bin' })).toBe(false);
    for (let i = 0; i < 10; i++) queueTarget(s, { kind: 'table', index: i % TABLES.length });
    expect(s.innkeeper.queue.length).toBe(TUNING.queueCapacity);
  });
});

describe('reputation', () => {
  it('drops when a guest runs out of patience', () => {
    const s = quietGame();
    const g = seatGuest(s, 2, ['stew'], 2);
    run(s, 2.1);
    expect(g.angry).toBe(true);
    expect(s.reputation).toBe(TUNING.startReputation - TUNING.reputationLost);
    expect(s.today.lost).toBe(1);
  });

  it('shuts the pub at zero reputation', () => {
    const s = quietGame();
    s.reputation = 5;
    seatGuest(s, 0, ['stew'], 1);
    run(s, 1.2);
    expect(s.phase).toBe('shutDown');
    const clock = s.clock;
    run(s, 5);
    expect(s.clock).toBe(clock); // frozen after closing
  });

  it('never goes above the maximum', () => {
    const s = quietGame();
    s.reputation = TUNING.maxReputation;
    const g = seatGuest(s, 0, ['butterbeer']);
    g.status = 'eating';
    g.eatTimer = 0.01;
    run(s, 0.1);
    expect(s.reputation).toBe(TUNING.maxReputation);
  });
});

describe('days', () => {
  it('closes the door at closing time and ends the day once everyone leaves', () => {
    const s = quietGame();
    run(s, TUNING.dayLength + 0.1);
    expect(s.phase).toBe('dayEnd');
  });

  it('waits for remaining guests before ending the day', () => {
    const s = quietGame();
    s.clock = TUNING.dayLength - 0.05;
    seatGuest(s, 0, ['stew'], 999);
    run(s, 1);
    expect(s.phase).toBe('lastOrders');
  });

  it('starts the next day fresh but keeps gold and reputation', () => {
    const s = quietGame();
    s.gold = 50;
    s.reputation = 33;
    s.innkeeper.hands = ['stew'];
    s.phase = 'dayEnd';
    startNextDay(s);
    expect(s.day).toBe(2);
    expect(s.phase).toBe('open');
    expect(s.gold).toBe(50);
    expect(s.reputation).toBe(33);
    expect(s.innkeeper.hands).toEqual([]);
    expect(s.guests).toEqual([]);
  });

  it('gets harder each day', () => {
    expect(TUNING.spawnInterval(4)).toBeLessThan(TUNING.spawnInterval(1));
    expect(TUNING.basePatience(4)).toBeLessThan(TUNING.basePatience(1));
    expect(TUNING.maxOrderSize(4)).toBeGreaterThan(TUNING.maxOrderSize(1));
  });
});

describe('guest chatter', () => {
  it('a seated guest shares a line from the lore file', () => {
    const s = quietGame();
    const g = seatGuest(s, 3, ['stew']);
    const line = guestTalks(s, 3);
    expect(line).not.toBeNull();
    expect(linesFor(g.character.id).map((l) => l.text)).toContain(line);
    expect(s.chatter?.name).toBe(g.character.name);
  });

  it('nobody talks at an empty table', () => {
    const s = quietGame();
    expect(guestTalks(s, 4)).toBeNull();
  });

  it('does not repeat recent lines', () => {
    const s = quietGame();
    seatGuest(s, 0, ['stew']);
    const said = Array.from({ length: TUNING.loreMemory }, () => guestTalks(s, 0));
    expect(new Set(said).size).toBe(said.length);
  });

  it('the chatter fades after a while', () => {
    const s = quietGame();
    seatGuest(s, 0, ['stew'], 999);
    guestTalks(s, 0);
    run(s, TUNING.chatterDuration + 0.1);
    expect(s.chatter).toBeNull();
  });

  it('every character-specific line belongs to a real character', () => {
    const ids = new Set(CHARACTERS.map((c) => c.id));
    for (const l of LORE) if (l.by) expect(ids.has(l.by)).toBe(true);
  });
});

describe('layouts', () => {
  const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const inside = (r: Rect, L: Layout) => r.x >= 0 && r.y >= 0 && r.x + r.w <= L.width && r.y + r.h <= L.height;

  for (const L of [LANDSCAPE, PORTRAIT]) {
    it(`${L.name}: every clickable area is on screen and none overlap`, () => {
      const rects = [...L.stations.map((s) => s.hit), ...L.tables.map((t) => t.hit), L.bin.hit];
      for (const r of rects) expect(inside(r, L)).toBe(true);
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) expect(overlaps(rects[i], rects[j])).toBe(false);
      }
    });

    it(`${L.name}: has the same stations and table count`, () => {
      expect(L.stations.map((s) => s.id)).toEqual(LANDSCAPE.stations.map((s) => s.id));
      expect(L.tables).toHaveLength(LANDSCAPE.tables.length);
    });

    it(`${L.name}: a full day plays out with guests reaching their seats`, () => {
      const s = createGame(5, L);
      run(s, 20);
      const seated = s.guests.filter((g) => g.status === 'waitingToOrder');
      expect(seated.length).toBeGreaterThan(0);
      for (const g of seated) expect(g.pos).toEqual(L.tables[g.table].seat);
    });
  }

  it('rotating mid-game keeps guests, orders, hands and queue', () => {
    const s = quietGame();
    const g = seatGuest(s, 2, ['stew', 'butterbeer']);
    g.status = 'waitingForFood';
    g.patience = 12;
    s.innkeeper.hands = ['stew'];
    queueTarget(s, { kind: 'table', index: 2 });
    setLayout(s, PORTRAIT);
    expect(s.layout).toBe(PORTRAIT);
    expect(g.pos).toEqual(PORTRAIT.tables[2].seat);
    expect(g.order).toEqual(['stew', 'butterbeer']);
    expect(g.patience).toBe(12);
    expect(s.innkeeper.hands).toEqual(['stew']);
    expect(s.innkeeper.pos).toEqual(PORTRAIT.tables[2].access);
    run(s, 0.1);
    expect(g.order).toEqual(['butterbeer']); // the queued delivery still happens
  });

  it('walking guests restart from the door after rotating', () => {
    const s = createGame(9);
    run(s, TUNING.firstGuestDelay + 0.5);
    const walker = s.guests.find((g) => g.status === 'walkingIn')!;
    setLayout(s, PORTRAIT);
    expect(walker.pos).toEqual(PORTRAIT.door);
    run(s, 8);
    expect(walker.pos).toEqual(PORTRAIT.tables[walker.table].seat);
  });
});
