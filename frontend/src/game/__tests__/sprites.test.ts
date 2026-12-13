import { describe, expect, it } from 'vitest';
import { CHARACTERS, INNKEEPER_LOOK } from '../data/characters';
import { personRows, scale2x, shade, shadeGrid } from '../sprites';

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

describe('scale2x', () => {
  it('doubles the grid size', () => {
    const out = scale2x(['ab', 'cd', 'ef']);
    expect(out).toHaveLength(6);
    for (const r of out) expect(r).toHaveLength(4);
  });

  it('keeps solid areas solid', () => {
    const out = scale2x(['aaa', 'aaa', 'aaa']);
    expect(out.slice(1, 5).map((r) => r.slice(1, 5))).toEqual(['aaaa', 'aaaa', 'aaaa', 'aaaa']);
  });

  it('rounds off a diagonal step', () => {
    // A single 'x' corner pixel against '.' gets its outer corner trimmed.
    const out = scale2x(['xx', 'x.']);
    expect(out[3][3]).toBe('.');
    expect(out[2][2]).toBe('x');
  });
});

describe('shading', () => {
  it('lightens and darkens colours within range', () => {
    expect(shade('#808080', 1)).toBe('#ffffff');
    expect(shade('#808080', -1)).toBe('#000000');
    expect(shade('#808080', 0)).toBe('#808080');
  });

  it('lights the top edge and shades the bottom edge', () => {
    const grid = shadeGrid(['...', '.r.', '.r.', '...'], { r: '#808080' });
    expect(grid[0][0]).toBeNull();
    expect(grid[1][1]).toBe(shade('#808080', 0.22));
    expect(grid[2][1]).toBe(shade('#808080', 0.22)); // left edge is clear, so lit
  });

  it('never shades outlines', () => {
    const grid = shadeGrid(['k'], { k: '#140c10' });
    expect(grid[0][0]).toBe('#140c10');
  });
});
