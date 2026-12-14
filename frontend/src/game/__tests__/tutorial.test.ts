import { describe, expect, it } from 'vitest';
import { createGame, endTutorial, queueTarget, TUNING, update, type GameState } from '../engine';
import { tutorialHint, tutorialStep } from '../tutorial';

function run(s: GameState, seconds: number, step = 1 / 30) {
  for (let t = 0; t < seconds; t += step) update(s, step);
}

describe('guided first serve', () => {
  it('walks the player through take order, pour, pick up and serve', () => {
    const s = createGame(1, undefined, { tutorial: true });
    expect(s.guests).toHaveLength(1);
    expect(s.guests[0].table).toBe(0);
    expect(s.guests[0].order).toEqual(['butterbeer']);
    expect(tutorialStep(s)).toBe('arrive');

    run(s, 10);
    expect(tutorialStep(s)).toBe('takeOrder');
    expect(tutorialHint(s)?.target).toEqual({ kind: 'table', index: 0 });

    queueTarget(s, { kind: 'table', index: 0 });
    run(s, 3);
    expect(tutorialStep(s)).toBe('pour');
    expect(tutorialHint(s)?.target).toEqual({ kind: 'station', id: 'tap' });

    queueTarget(s, { kind: 'station', id: 'tap' });
    run(s, 2.5);
    expect(['wait', 'pickUp']).toContain(tutorialStep(s));
    run(s, 2.5);
    expect(tutorialStep(s)).toBe('pickUp');

    queueTarget(s, { kind: 'station', id: 'tap' });
    run(s, 1);
    expect(tutorialStep(s)).toBe('serve');

    queueTarget(s, { kind: 'table', index: 0 });
    run(s, 3);
    expect(tutorialStep(s)).toBe('enjoy');
    expect(tutorialHint(s)?.target).toBeNull();

    run(s, 20);
    expect(s.tutorial).toBe(false);
    expect(s.totalServed).toBe(1);
  });

  it('stops the clock, arrivals and patience while it runs', () => {
    const s = createGame(2, undefined, { tutorial: true });
    run(s, 60);
    expect(s.clock).toBe(0);
    expect(s.guests).toHaveLength(1);
    expect(s.guests[0].patience).toBe(s.guests[0].maxPatience);
    expect(s.reputation).toBe(TUNING.startReputation);
  });

  it('can be skipped, which opens the doors', () => {
    const s = createGame(3, undefined, { tutorial: true });
    endTutorial(s);
    expect(s.tutorial).toBe(false);
    expect(tutorialHint(s)).toBeNull();
    run(s, 2);
    expect(s.clock).toBeGreaterThan(0);
  });

  it('is off by default', () => {
    expect(createGame(4).tutorial).toBe(false);
  });
});

describe('pacing', () => {
  it('day 1 never seats more than two guests at once', () => {
    const s = createGame(11);
    for (let i = 0; i < TUNING.dayLength; i++) {
      run(s, 1);
      expect(s.guests.filter((g) => g.status !== 'leaving').length).toBeLessThanOrEqual(2);
    }
  });

  it('pressure grows each day but stays reasonable', () => {
    expect(TUNING.maxGuests(1)).toBe(2);
    expect(TUNING.maxGuests(4)).toBe(5);
    expect(TUNING.basePatience(1)).toBeGreaterThanOrEqual(60);
    expect(TUNING.spawnInterval(1)).toBeGreaterThanOrEqual(12);
    expect(TUNING.basePatience(10)).toBeGreaterThanOrEqual(30);
  });
});
