import { describe, expect, it } from 'vitest';
import { avlFrom, deleteTrace, drain, emptyAvl, heightOfAvl, insertTrace, levelTokens, parseKeys, treeOfAvl, type AvlModel } from './avl';
import { levelArray, size } from './tree';
import cpp from './__fixtures__/cpp.json';

const avlCases = cpp.week10avl.map((c, i) => [i, c] as const);

const last = <T>(steps: T[]): T => steps[steps.length - 1];
const text = (tokens: (number | null)[]): string => tokens.map((t) => (t === null ? 'null' : String(t))).join(' ');

const invariants = (m: AvlModel): void => {
  for (const n of m.nodes.values()) {
    const [l, r] = n.kids;
    expect(n.bf, `bFactor of ${n.val}`).toBe(heightOfAvl(m, l) - heightOfAvl(m, r));
    expect(Math.abs(n.bf), `|bFactor| of ${n.val}`).toBeLessThanOrEqual(1);
    for (const kid of [l, r]) if (kid !== null) expect(m.nodes.get(kid)!.parent).toBe(n.id);
  }
  if (m.root !== null) expect(m.nodes.get(m.root)!.parent).toBeNull();
};

describe('task 7: the balanced tree agrees with solutions/7.cpp', () => {
  it.each(avlCases)('case %i: every insert and every delete', (_, c) => {
    const m = emptyAvl();
    const snapshots = [...c.inserts.map((k) => ['+', k] as const), ...c.deletes.map((k) => ['-', k] as const)];
    snapshots.forEach(([op, k], i) => {
      drain(op === '+' ? insertTrace(m, k) : deleteTrace(m, k));
      expect(levelTokens(m), `${op}${k} (${i})`).toEqual(c.after[i].keys);
      expect(levelTokens(m, true), `${op}${k} (${i}) balance factors`).toEqual(c.after[i].bf);
      invariants(m);
    });
    expect(m.nodes.size).toBe(0);
    expect(m.root).toBeNull();
  });

  it('rotates once for each of the four cases', () => {
    const cases: [string, string, string[]][] = [
      ['LL', '3 2 1', ['2', '1', '3']],
      ['RR', '1 2 3', ['2', '1', '3']],
      ['LR', '3 1 2', ['2', '1', '3']],
      ['RL', '1 3 2', ['2', '1', '3']],
    ];
    for (const [name, keys, expected] of cases) {
      const m = avlFrom(parseKeys(keys));
      expect(levelTokens(m), name).toEqual(expected);
      expect(levelTokens(m, true), name).toEqual(['0', '0', '0']);
    }
  });

  it('names the case it is in', () => {
    const m = avlFrom([3, 1]);
    const steps = drain(insertTrace(m, 2));
    expect(steps.some((s) => s.message.includes('LR'))).toBe(true);
    expect(steps.filter((s) => s.message.includes('ротация')).length).toBeGreaterThan(1);
  });

  it('stops climbing as soon as a balance factor becomes 0', () => {
    const m = avlFrom([2, 1]);
    expect(levelTokens(m, true)).toEqual(['1', '0']);
    const steps = drain(insertTrace(m, 3));
    const stop = steps.find((s) => s.message.includes('изравни'));
    expect(stop).toBeDefined();
    expect(stop!.message).toContain('същата височина');
    expect(levelTokens(m, true)).toEqual(['0', '0', '0']);
    expect(steps.filter((s) => s.message.includes('качваме се'))).toHaveLength(0);
  });

  it('keeps the height logarithmic where a plain BST would degenerate', () => {
    const climbing = avlFrom(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(heightOfAvl(climbing)).toBe(4);
    expect(size(treeOfAvl(climbing))).toBe(15);
    expect(levelTokens(climbing)[0]).toBe('8');
  });

  it('refuses to delete a key it cannot find', () => {
    const m = avlFrom([5, 3, 8]);
    const steps = drain(deleteTrace(m, 42));
    expect(steps).toHaveLength(1);
    expect(last(steps).kind).toBe('error');
    expect(levelTokens(m)).toEqual(['5', '3', '8']);
  });

  it('replaces a node with two children by its successor', () => {
    const m = avlFrom([5, 3, 8, 7, 9]);
    const steps = drain(deleteTrace(m, 8));
    expect(steps.some((s) => s.message.includes('наследника'))).toBe(true);
    expect(levelTokens(m)).toEqual(['5', '3', '9', 'null', 'null', '7']);
  });

  it('reads the keys the way the field is written', () => {
    expect(parseKeys('[5, 3, 8]')).toEqual([5, 3, 8]);
    expect(parseKeys('')).toEqual([]);
  });
});

describe('the presets and the edge cases of the AVL widget', () => {
  it('balances every case a preset offers, plus the empty tree', () => {
    const cases: [string, 'insert' | 'delete', number][] = [
      ['30 20 40 10 25', 'insert', 5],
      ['20 10 30 25 40', 'insert', 50],
      ['30 20 40 10 25', 'insert', 22],
      ['30 20 40 35 50', 'insert', 32],
      ['1 2 3 4 5 6 7', 'insert', 8],
      ['50 25 75 10 30 60 80 5 15', 'delete', 25],
      ['21 6 40 11 7 4 10 25 30 20 16 24 15', 'delete', 7],
      ['', 'insert', 1],
      ['', 'delete', 1],
      ['5', 'delete', 9],
    ];
    for (const [keys, op, value] of cases) {
      const m = avlFrom(parseKeys(keys));
      const steps = drain(op === 'insert' ? insertTrace(m, value) : deleteTrace(m, value));
      expect(steps.length, `${keys} ${op} ${value}`).toBeGreaterThan(0);
      invariants(m);
    }
  });

  it('rotates once at the four named cases', () => {
    const named: [string, number, string][] = [
      ['30 20 40 10 25', 5, 'LL'],
      ['20 10 30 25 40', 50, 'RR'],
      ['30 20 40 10 25', 22, 'LR'],
      ['30 20 40 35 50', 32, 'RL'],
    ];
    for (const [keys, value, name] of named) {
      const m = avlFrom(parseKeys(keys));
      const steps = drain(insertTrace(m, value));
      expect(steps.some((s) => s.message.includes(`случаят ${name}`)), `${keys} +${value}`).toBe(true);
      invariants(m);
    }
  });
});
