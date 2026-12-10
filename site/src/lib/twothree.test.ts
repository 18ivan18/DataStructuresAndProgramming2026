import { describe, expect, it } from 'vitest';
import { colorsOf, insertTrace, rbFrom, snapshot } from './rb';
import { nullDepths, twoThreeOf } from './twothree';

const view = (keys: number[]) => {
  const m = rbFrom(keys);
  return twoThreeOf(snapshot(m), m.root, colorsOf(m));
};
const shape = (keys: number[]) => {
  const t = view(keys);
  return [...t.groups.values()].sort((a, b) => a.depth - b.depth || a.x - b.x).map((g) => `${g.depth}:${g.keys.join(' ')}`);
};

describe('red-black tree read as a 2-3 tree', () => {
  it('folds a left red child into a 3-node', () => {
    expect(shape([10, 20])).toEqual(['0:10 20']);
  });

  it('splits on the third key: the middle one goes up', () => {
    expect(shape([10, 20, 30])).toEqual(['0:20', '1:10', '1:30']);
  });

  it('grows from the bottom: 1..7 gives a perfectly balanced 2-3 tree', () => {
    expect(shape([1, 2, 3, 4, 5, 6, 7])).toEqual(['0:4', '1:2', '1:6', '2:1', '2:3', '2:5', '2:7']);
  });

  it('every valid tree is perfectly balanced and has no 4-nodes', () => {
    for (let n = 1; n <= 60; n++) {
      const keys = Array.from({ length: n }, (_, i) => (i * 37) % 101);
      const t = view(keys);
      expect(nullDepths(t)).toHaveLength(1);
      for (const g of t.groups.values()) expect(g.keys.length).toBeLessThanOrEqual(2);
      const all = [...t.groups.values()].flatMap((g) => g.keys.map(Number));
      expect(all.sort((a, b) => a - b)).toEqual([...new Set(keys)].sort((a, b) => a - b));
    }
  });

  it('shows the temporary 4-node in the middle of an insert', () => {
    const m = rbFrom([10, 20]);
    const steps = [...insertTrace(m, 30)];
    const fours = steps.filter((s) => [...twoThreeOf(s.nodes, s.root, s.colors).groups.values()].some((g) => g.keys.length === 3));
    expect(fours.length).toBeGreaterThan(0);
  });

  it('keeps children in key order under their slots', () => {
    const t = view([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const g of t.groups.values()) {
      expect(g.slots).toEqual([...g.slots].sort((a, b) => a - b));
      g.kids.forEach((kid, i) => {
        const keys = t.groups.get(kid)!.keys.map(Number);
        const slot = g.slots[i];
        if (slot > 0) expect(Math.min(...keys)).toBeGreaterThan(Number(g.keys[slot - 1]));
        if (slot < g.keys.length) expect(Math.max(...keys)).toBeLessThan(Number(g.keys[slot]));
      });
    }
  });
});
