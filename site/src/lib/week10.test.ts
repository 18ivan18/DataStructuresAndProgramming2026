import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TreeDiagram } from '../components/TreeDiagram';
import { avlFrom, deleteTrace, drain, emptyAvl, heightOfAvl, insertTrace, levelTokens, parseKeys, treeOfAvl, type AvlModel } from './avl';
import {
  blackHeight,
  colorsOf,
  contains,
  deleteTrace as rbDelete,
  emptyRb,
  heightOfRb,
  insertTrace as rbInsert,
  keysInOrder,
  levelTokens as rbTokens,
  rbFrom,
  treeOfRb,
  type RbModel,
} from './rb';
import { treeOf } from './bst';
import { layout, levelArray, size } from './tree';
import cpp from './__fixtures__/cpp.json';

const avlCases = cpp.week10avl.map((c, i) => [i, c] as const);
const rbCases = cpp.week10rb.map((c, i) => [i, c] as const);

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

const rbInvariants = (m: RbModel): void => {
  const red = (id: number | null): boolean => id !== null && m.nodes.get(id)!.red;
  if (m.root !== null) expect(red(m.root), 'the root is black').toBe(false);
  for (const n of m.nodes.values()) {
    const [l, r] = n.kids;
    expect(red(r), `no red link to the right of ${n.val}`).toBe(false);
    if (n.id !== m.root) expect(red(n.id) && red(l), `no two reds in a row at ${n.val}`).toBe(false);
  }
  const paths: number[] = [];
  const walk = (id: number | null, black: number): void => {
    if (id === null) {
      paths.push(black);
      return;
    }
    const next = black + (m.nodes.get(id)!.red ? 0 : 1);
    walk(m.nodes.get(id)!.kids[0], next);
    walk(m.nodes.get(id)!.kids[1], next);
  };
  walk(m.root, 0);
  expect(new Set(paths).size, `one black height, got ${[...new Set(paths)].join(', ')}`).toBeLessThanOrEqual(1);
};

describe('task 2: the left-leaning red-black tree agrees with RedBlackTree.h', () => {
  it.each(rbCases)('case %i: every insert and every delete, keys and colours', (_, c) => {
    const m = emptyRb();
    const ops = [...c.inserts.map((k) => ['+', k] as const), ...c.deletes.map((k) => ['-', k] as const)];
    ops.forEach(([op, k], i) => {
      drain(op === '+' ? rbInsert(m, k) : rbDelete(m, k));
      expect(rbTokens(m), `${op}${k} (${i})`).toEqual(c.after[i].keys);
      expect(rbTokens(m, true), `${op}${k} (${i}) colours`).toEqual(c.after[i].colors);
      rbInvariants(m);
    });
    expect(m.nodes.size).toBe(0);
    expect(m.root).toBeNull();
  });

  it('puts the new node in red and ends with a black root', () => {
    const m = emptyRb();
    const steps = drain(rbInsert(m, 5));
    expect(steps.some((s) => s.message.includes('влиза червен'))).toBe(true);
    expect(colorsOf(m)[m.root!]).toBe('black');
  });

  it('turns a red right link into a left one', () => {
    const m = rbFrom([10]);
    const steps = drain(rbInsert(m, 20));
    expect(steps.some((s) => s.message.includes('не допуска червена връзка вдясно'))).toBe(true);
    expect(rbTokens(m)).toEqual(['20', '10']);
    expect(rbTokens(m, true)).toEqual(['B', 'R']);
  });

  it('splits a four-node by flipping the colours, with no rotation', () => {
    const m = rbFrom([10, 20]);
    const steps = drain(rbInsert(m, 30));
    const flip = steps.find((s) => s.message.includes('4-възел'));
    expect(flip).toBeDefined();
    expect(steps.some((s) => s.message.includes('без да местим указатели'))).toBe(true);
    expect(rbTokens(m)).toEqual(['20', '10', '30']);
    expect(rbTokens(m, true)).toEqual(['B', 'B', 'B']);
  });

  it('keeps the height logarithmic where a plain BST would degenerate', () => {
    const climbing = rbFrom(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(keysInOrder(climbing)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(heightOfRb(climbing)).toBe(3);
    expect(blackHeight(climbing)).toBe(4);
    expect(size(treeOfRb(climbing))).toBe(15);
    rbInvariants(climbing);
  });

  it('stays under 2 log2(n + 1) on a thousand ascending keys, as RedBlack/main.cpp asserts', () => {
    const big = rbFrom(Array.from({ length: 1000 }, (_, i) => i));
    expect(big.nodes.size).toBe(1000);
    expect(heightOfRb(big)).toBeLessThanOrEqual(20);
    rbInvariants(big);
  });

  it('refuses to delete a key it cannot find, and changes nothing', () => {
    const m = rbFrom([5, 3, 8]);
    const before = rbTokens(m, true);
    const steps = drain(rbDelete(m, 42));
    expect(steps).toHaveLength(1);
    expect(last(steps).kind).toBe('error');
    expect(rbTokens(m)).toEqual(['5', '3', '8']);
    expect(rbTokens(m, true)).toEqual(before);
  });

  it('copies the heir key over the deleted node instead of moving the node', () => {
    const m = rbFrom([10, 5, 15, 12, 20]);
    const steps = drain(rbDelete(m, 10));
    expect(steps.some((s) => s.message.includes('сочи възел с друг ключ'))).toBe(true);
    expect(contains(m, 10)).toBe(false);
    expect(keysInOrder(m)).toEqual([5, 12, 15, 20]);
    rbInvariants(m);
  });

  it('borrows a red from the root when the root has no red child', () => {
    const m = rbFrom([10, 5, 15]);
    expect(rbTokens(m, true)).toEqual(['B', 'B', 'B']);
    const steps = drain(rbDelete(m, 5));
    expect(steps.some((s) => s.message.includes('назаем'))).toBe(true);
    expect(keysInOrder(m)).toEqual([10, 15]);
    rbInvariants(m);
  });

  it('empties and refills without leaving a node behind', () => {
    const m = emptyRb();
    for (const k of [4, 9, 2, 7, 1, 6, 3, 8, 5]) drain(rbInsert(m, k));
    for (const k of [9, 1, 5, 4, 7, 2, 8, 3, 6]) drain(rbDelete(m, k));
    expect(m.nodes.size).toBe(0);
    expect(m.root).toBeNull();
    drain(rbInsert(m, 42));
    expect(rbTokens(m)).toEqual(['42']);
    expect(rbTokens(m, true)).toEqual(['B']);
  });

  it('writes the same value twice without touching the structure', () => {
    const m = rbFrom([10, 5, 15]);
    const before = [rbTokens(m), rbTokens(m, true)];
    const steps = drain(rbInsert(m, 10));
    expect(steps.some((s) => s.message.includes('вече е в дървото'))).toBe(true);
    expect([rbTokens(m), rbTokens(m, true)]).toEqual(before);
  });

  it('every step is a drawable tree with a colour for every node', () => {
    const m = rbFrom([50, 25, 75, 10, 30, 60, 80]);
    for (const step of [...rbInsert(m, 35), ...rbDelete(m, 25)]) {
      expect(step.colors, step.message).toBeDefined();
      const ids = step.nodes.map((n) => n.id);
      expect(Object.keys(step.colors!).map(Number).sort()).toEqual([...ids].sort());
      expect(size(treeOfRb(m))).toBe(m.nodes.size);
    }
  });

  it('balances every case the widget offers as a preset', () => {
    const cases: [string, 'insert' | 'delete', number][] = [
      ['', 'insert', 1],
      ['', 'delete', 1],
      ['5', 'delete', 5],
      ['1 2 3 4 5 6 7', 'insert', 8],
      ['7 6 5 4 3 2 1', 'insert', 0],
      ['30 20 40 10 25 35 50', 'insert', 45],
      ['50 25 75 10 30 60 80', 'delete', 50],
      ['50 25 75 10 30 60 80', 'delete', 10],
      ['20 10 30 5 15 25 35', 'delete', 20],
    ];
    for (const [keys, op, value] of cases) {
      const m = rbFrom(parseKeys(keys));
      const steps = drain(op === 'insert' ? rbInsert(m, value) : rbDelete(m, value));
      expect(steps.length, `${keys} ${op} ${value}`).toBeGreaterThan(0);
      rbInvariants(m);
    }
  });
});

const svgOf = (step: { nodes: Parameters<typeof treeOf>[0]; root: number | null; marks: Record<number, string>; colors?: Record<number, string> }): string =>
  renderToStaticMarkup(
    createElement(TreeDiagram, {
      nodes: step.nodes,
      cells: layout(treeOf(step.nodes, step.root)),
      marks: step.marks as never,
      colors: step.colors as never,
      label: 'тест',
      stubs: false,
    }),
  );

describe('the red-black colours reach the drawing', () => {
  it('paints a red node red and a black node black', () => {
    const model = rbFrom([10]);
    const steps = [...rbInsert(model, 20)];
    const withRed = steps.find((s) => Object.values(s.colors ?? {}).includes('red'))!;
    expect(withRed, 'some step has a red node').toBeDefined();
    const svg = svgOf(withRed);
    expect(svg).toMatch(/class="tn-node[^"]* rb rb-red"/);
    expect(svg).toMatch(/class="tn-node[^"]* rb rb-black"/);
    expect(svg).toContain('tn-disc');
  });

  it('draws the link to a red child as a red link', () => {
    const model = rbFrom([30, 20]);
    const svg = svgOf({ nodes: [...model.nodes.values()].map((n) => ({ id: n.id, val: n.val, kids: [...n.kids] })), root: model.root, marks: {}, colors: colorsOf(model) });
    expect(svg).toContain('tn-edge rb-link');
  });

  it('keeps the mark as a halo ring instead of overwriting the colour', () => {
    const model = rbFrom([50, 25, 75, 10, 30]);
    const steps = [...rbDelete(model, 25)];
    const marked = steps.find((s) => Object.values(s.marks).includes('current'))!;
    const svg = svgOf(marked);
    expect(svg).toContain('tn-halo');
    expect(svg).toMatch(/tn-node current rb rb-(red|black)/);
  });

  it('draws no colour classes at all for a tree without colours', () => {
    const model = rbFrom([10, 20]);
    const svg = svgOf({ nodes: [...model.nodes.values()].map((n) => ({ id: n.id, val: n.val, kids: [...n.kids] })), root: model.root, marks: {} });
    expect(svg).not.toContain('rb-black');
    expect(svg).not.toContain('tn-halo');
    expect(svg).toContain('tn-node');
  });
});
