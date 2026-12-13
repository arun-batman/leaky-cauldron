import { describe, expect, it } from 'vitest';
import { CHARACTERS, INNKEEPER_LOOK } from '../data/characters';
import { personRows } from '../sprites';

describe('person sprites', () => {
  it('every character bakes to a 14x26 grid', () => {
    for (const c of CHARACTERS) {
      const rows = personRows(c.look);
      expect(rows).toHaveLength(26);
      for (const r of rows) expect(r).toHaveLength(14);
    }
    const keeper = personRows(INNKEEPER_LOOK, true);
    expect(keeper).toHaveLength(26);
    for (const r of keeper) expect(r).toHaveLength(14);
  });
});
