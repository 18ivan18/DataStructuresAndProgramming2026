import { describe, expect, it } from 'vitest';
import { drain } from './avl';
import { LOOP_CODE, loopTrace, opsTrace, parseCells, parseOps, type IterStep, type LoopMode } from './iter';
import { levelArray, size } from './tree';
import { erase, findKey, hop, inorder, modelOf, mutateTrace, treeOfKeys, walkTrace } from './bstiter';
import { inorderOf, invertTrace, parseChars, parseItems, seqTreeTrace, treeFromStep } from './week09';
import { parseLevelArray } from './tree';
import type { BstStep } from './bst';
import cpp from './__fixtures__/cpp.json';

const vectorCases = cpp.week9vector.map((c, i) => [i, c] as const);
const opCases = cpp.week9ops.map((c, i) => [i, c] as const);
const invertCases = cpp.week9invert.map((c, i) => [i, c] as const);
const seqCases = cpp.week9seq.map((c, i) => [i, c] as const);
const biterCases = cpp.week9biter.map((c, i) => [i, c] as const);
const strCases = cpp.week9str.map((c, i) => [i, c] as const);

const run = <T>(gen: Generator<T>): T[] => [...gen];
const last = <T>(steps: T[]): T => steps[steps.length - 1];
const text = (tokens: (number | null)[]): string => tokens.map((t) => (t === null ? 'null' : String(t))).join(' ');


describe('the three loops over Vector agree with implementation/Vector', () => {
  const modes: [LoopMode, 'byIndex' | 'byIterator' | 'byRange'][] = [
    ['index', 'byIndex'],
    ['iterator', 'byIterator'],
    ['range', 'byRange'],
    ['desugar', 'byRange'],
  ];

  it.each(vectorCases)('case %i prints the same values in all four forms', (_, c) => {
    for (const [mode, field] of modes) {
      const steps = run(loopTrace(c.values.map(String), mode));
      expect(last(steps).out, mode).toEqual(c[field].map(String));
      expect(last(steps).kind, mode).toBe('ok');
    }
  });

  it.each(vectorCases)('case %i ends on end(), which is distance %i from begin()', (_, c) => {
    for (const [mode] of modes) {
      const steps = run(loopTrace(c.values.map(String), mode));
      expect(last(steps).at, mode).toBe(c.distance);
    }
  });

  it('reads every cell exactly once, in order', () => {
    const steps = run(loopTrace(['11', '22', '33'], 'iterator'));
    expect(last(steps).done).toEqual([0, 1, 2]);
    const printed = steps.filter((s) => s.kind === 'visit').map((s) => s.returned);
    expect(printed).toEqual(['11', '22', '33']);
  });

  it('checks the condition once more than it runs the body', () => {
    const steps = run(loopTrace(['1', '2', '3', '4'], 'iterator'));
    const checks = steps.filter((s) => s.message.includes('!='));
    expect(checks).toHaveLength(5);
    expect(last(checks).message).toContain('цикълът свършва');
  });

  it('never enters the body of an empty vector', () => {
    for (const mode of ['index', 'iterator', 'range', 'desugar'] as LoopMode[]) {
      const steps = run(loopTrace([], mode));
      expect(steps.some((s) => s.kind === 'visit')).toBe(false);
      expect(last(steps).out).toEqual([]);
    }
  });

  it('takes end(v) once, before the loop', () => {
    const steps = run(loopTrace(['1', '2'], 'desugar'));
    expect(steps[0].line).toBe(5);
    expect(steps[0].message).toContain('веднъж');
    expect(steps.filter((s) => s.line === 5)).toHaveLength(1);
  });

  it('points at lines that exist in the listing it is showing', () => {
    for (const mode of ['index', 'iterator', 'range', 'desugar'] as LoopMode[]) {
      for (const step of run(loopTrace(['1', '2'], mode))) {
        expect(step.line, mode).toBeGreaterThan(0);
        expect(step.line, mode).toBeLessThanOrEqual(LOOP_CODE[mode].length);
      }
    }
  });

  it('reads the input the way the field is written', () => {
    expect(parseCells('[1.1, 2.2, 3.3]')).toEqual(['1.1', '2.2', '3.3']);
    expect(parseCells('')).toEqual([]);
  });

  it('spells every type out, so no listing leans on auto', () => {
    for (const [mode, lines] of Object.entries(LOOP_CODE)) {
      for (const line of lines) expect(line, `${mode}: ${line}`).not.toMatch(/\bauto\b/);
    }
    expect(LOOP_CODE.desugar.join('\n')).toContain('Vector<int>::Iterator __end = end(v);');
    expect(LOOP_CODE.desugar.join('\n')).toContain('for (Vector<int>::Iterator __loop = begin(v); __loop != __end; __loop++)');
  });
});

describe('the random access operators agree with Vector<int>::Iterator', () => {
  const applied = (steps: IterStep[]): IterStep[] => steps.slice(1, steps.length - 1);

  it.each(opCases)('case %i', (_, c) => {
    const ops = parseOps(c.ops.join(' '));
    expect(ops.map((o) => o.text)).toEqual(c.ops);
    const steps = applied(run(opsTrace(c.values.map(String), ops)));
    expect(steps).toHaveLength(c.ops.length);
    expect(steps.map((s) => s.at)).toEqual(c.at);
    expect(steps.map((s) => s.returned ?? '')).toEqual(c.returned);
  });

  it('gives the old position back from the postfix form and the new one from the prefix', () => {
    const steps = applied(run(opsTrace(['5', '6', '7'], parseOps('it++ ++it'))));
    expect(steps[0].returned).toBe('0');
    expect(steps[0].at).toBe(1);
    expect(steps[1].returned).toBeUndefined();
    expect(steps[1].at).toBe(2);
  });

  it('refuses to step outside [begin, end] instead of pretending', () => {
    const steps = run(opsTrace(['1', '2'], parseOps('--it it+=2 ++it')));
    expect(steps[1].kind).toBe('error');
    expect(steps[1].at).toBe(0);
    expect(steps[2].at).toBe(2);
    expect(steps[3].kind).toBe('error');
  });

  it('calls dereferencing end() what it is', () => {
    const steps = run(opsTrace(['1'], parseOps('++it *it')));
    expect(steps[2].kind).toBe('error');
    expect(steps[2].message).toContain('undefined behavior');
  });

  it('reads every operator spelling the fixtures use, and ignores what it cannot read', () => {
    expect(parseOps('++it it++ --it it-- it+=2 it-=1 *it it[1] it-begin end-it it==end it<end').map((o) => o.kind)).toEqual([
      'inc',
      'postInc',
      'dec',
      'postDec',
      'plus',
      'minus',
      'deref',
      'index',
      'distance',
      'endDistance',
      'eqEnd',
      'ltEnd',
    ]);
    expect(parseOps('it += 2, *it')).toHaveLength(2);
    expect(parseOps('it->foo')).toEqual([]);
  });
});

describe('task 1: the mirrored tree agrees with solutions/1.cpp', () => {
  const tree = (steps: BstStep[]) => treeFromStep(last(steps));

  it.each(invertCases)('case %i, recursively', (_, c) => {
    expect(levelArray(tree(run(invertTrace(parseLevelArray(text(c.tokens)), 'rec'))))).toEqual(c.inverted);
  });

  it.each(invertCases)('case %i, with the queue', (_, c) => {
    expect(levelArray(tree(run(invertTrace(parseLevelArray(text(c.tokens)), 'bfs'))))).toEqual(c.iterative);
  });

  it.each(invertCases)('case %i swaps every node exactly once', (_, c) => {
    const start = parseLevelArray(text(c.tokens));
    for (const mode of ['rec', 'bfs'] as const) {
      const steps = run(invertTrace(start, mode));
      expect(steps.filter((s) => s.kind === 'visit')).toHaveLength(size(start));
    }
  });

  it('turns the children of the root over first in BFS and last in recursion', () => {
    const start = parseLevelArray('4 2 7 1 3 6 9');
    const rec = run(invertTrace(start, 'rec')).filter((s) => s.kind === 'visit');
    const bfs = run(invertTrace(start, 'bfs')).filter((s) => s.kind === 'visit');
    expect(rec[rec.length - 1].message).toContain('4');
    expect(bfs[0].message).toContain('4');
  });

  it('says nothing to do for an empty tree', () => {
    const steps = run(invertTrace(parseLevelArray(''), 'rec'));
    expect(steps).toHaveLength(1);
    expect(last(steps).result).toBe('nullptr');
  });
});

describe('tasks 3 and 4: the tree of a sequence agrees with solutions/3.cpp and 4.cpp', () => {
  it.each(seqCases)('case %i builds the same tree from a vector', (_, c) => {
    const steps = run(seqTreeTrace(c.v.map(String), null));
    const tree = treeFromStep(last(steps));
    expect(levelArray(tree)).toEqual(c.level);
    expect(inorderOf(tree)).toEqual(c.inorder.map(String));
  });

  it.each(seqCases)('case %i finds the same best path', (_, c) => {
    const steps = run(seqTreeTrace(c.v.map(String), null));
    expect(last(steps).out).toEqual(c.path.map(String));
  });

  it.each(strCases)('case %i builds the same tree from a string', (_, c) => {
    const steps = run(seqTreeTrace(parseChars(c.s), c.c));
    const tree = treeFromStep(last(steps));
    expect(levelArray(tree)).toEqual(c.level);
    expect(inorderOf(tree).join('')).toBe(c.inorder);
  });

  it.each(strCases)('case %i finds the same path for its character', (_, c) => {
    const steps = run(seqTreeTrace(parseChars(c.s), c.c));
    expect(last(steps).out.join('')).toBe(c.path);
  });

  it('takes the middle of the slice, which leaves the right side shorter for an even count', () => {
    const steps = run(seqTreeTrace(parseItems('1 2'), null));
    const tree = treeFromStep(last(steps));
    expect(levelArray(tree)).toEqual(['2', '1']);
  });

  it('prefers the left path when the two sides tie, like `>=` in the code', () => {
    const steps = run(seqTreeTrace(parseItems('1 1 1 1 1'), null));
    expect(last(steps).out).toEqual(['1', '1', '1']);
  });

  it('badges every node with the weight of its own best path', () => {
    const steps = run(seqTreeTrace(parseItems('1 2 3 4 5 6'), null));
    const tree = treeFromStep(last(steps));
    const root = tree.nodes.get(tree.root!)!;
    expect(root.val).toBe('4');
    expect(last(steps).badges?.[root.id]).toBe('15');
  });

  it('says nothing to build for an empty input', () => {
    for (const items of [[], parseChars('')]) {
      const steps = run(seqTreeTrace(items, null));
      expect(steps).toHaveLength(1);
      expect(last(steps).result).toBe('nullptr');
    }
  });
});

describe('the presets and the edge cases of the widgets', () => {
  it('traces every loop over every vector a preset offers', () => {
    const modes: LoopMode[] = ['index', 'iterator', 'range', 'desugar'];
    for (const text of ['11 22 33 44', '5', '', 'oops']) {
      for (const mode of modes) {
        const steps = [...loopTrace(parseCells(text), mode)];
        expect(steps.length, `${text} ${mode}`).toBeGreaterThan(0);
        expect(steps[steps.length - 1].out).toEqual(parseCells(text));
      }
    }
  });

  it('traces every list of operations a preset offers', () => {
    for (const ops of ['++it ++it *it it-begin', 'it+=2 *it it[1] end-it', '++it it++ *it it==end', '*it --it it<end']) {
      const parsed = parseOps(ops);
      const steps = [...opsTrace(parseCells('11 22 33 44 55'), parsed)];
      expect(steps.length, ops).toBe(parsed.length + 2);
    }
    expect([...opsTrace(parseCells('1 2 3'), parseOps(''))]).toHaveLength(2);
  });

  it('inverts every tree a preset offers, both ways', () => {
    for (const text of ['4 2 7 1 3 6 9', '2 1 3', '1 2 3 null 5', '1 null 2 null 3', '']) {
      for (const mode of ['rec', 'bfs'] as const) {
        const steps = [...invertTrace(parseLevelArray(text), mode)];
        expect(steps.length, `${text} ${mode}`).toBeGreaterThan(0);
      }
      const rec = [...invertTrace(parseLevelArray(text), 'rec')];
      const bfs = [...invertTrace(parseLevelArray(text), 'bfs')];
      const last = (steps: BstStep[]) => levelArray(treeFromStep(steps[steps.length - 1]));
      expect(last(rec)).toEqual(last(bfs));
    }
  });

  it('builds a tree from every sequence a preset offers', () => {
    for (const v of ['1 2 3 4 5 6', '10 1 1 1 1', '3 9 20 15 7', '1 2', '7', '']) {
      const steps = [...seqTreeTrace(parseItems(v), null)];
      expect(steps.length, v).toBeGreaterThan(0);
      expect(inorderOf(treeFromStep(steps[steps.length - 1])).join(' ')).toBe(parseItems(v).join(' '));
    }
    for (const s of ['aaXXX', 'abcde', 'abracadabra', 'ab', '']) {
      for (const c of ['X', 'a', 'z']) {
        const steps = [...seqTreeTrace(parseChars(s), c)];
        expect(steps.length, `${s} ${c}`).toBeGreaterThan(0);
        expect(inorderOf(treeFromStep(steps[steps.length - 1])).join('')).toBe(s);
      }
    }
  });

  it('keeps every node of every step hanging off the root, so the picture shows the tree as it grows', () => {
    const drawn = (step: BstStep): number => {
      const by = new Map(step.nodes.map((n) => [n.id, n]));
      const seen = new Set<number>();
      const walk = (id: number | null): void => {
        if (id === null || seen.has(id)) return;
        seen.add(id);
        for (const kid of by.get(id)!.kids) walk(kid);
      };
      walk(step.root);
      return seen.size;
    };
    for (const v of ['1 2 3 4 5 6', '10 1 1 1 1', '3 9 20 15 7', '1 2', '7']) {
      for (const [i, step] of [...seqTreeTrace(parseItems(v), null)].entries()) {
        expect(drawn(step), `${v} step ${i}`).toBe(step.nodes.length);
      }
    }
    for (const s of ['aaXXX', 'abcde', 'abracadabra', 'ab']) {
      for (const [i, step] of [...seqTreeTrace(parseChars(s), 'X')].entries()) {
        expect(drawn(step), `${s} step ${i}`).toBe(step.nodes.length);
      }
    }
    for (const t of ['4 2 7 1 3 6 9', '2 1 3', '1 2 3 null 5', '1 null 2 null 3']) {
      for (const mode of ['rec', 'bfs'] as const) {
        for (const [i, step] of [...invertTrace(parseLevelArray(t), mode)].entries()) {
          expect(drawn(step), `${t} ${mode} step ${i}`).toBe(step.nodes.length);
        }
      }
    }
  });

});

describe('task 3: the two-way iterator agrees with solutions/3.cpp', () => {
  const walked = (steps: BstStep[]): string[] => steps[steps.length - 1].out;

  it.each(biterCases)('case %i: ++ from begin() and -- from end()', (_, c) => {
    const tree = treeOfKeys(c.inserts);
    expect(walked(run(walkTrace(tree, 'forward'))).map(Number)).toEqual(c.forward);
    expect(walked(run(walkTrace(tree, 'backward'))).map(Number)).toEqual(c.backward);
  });

  it.each(biterCases)('case %i: the successor and the predecessor of every key', (_, c) => {
    const m = modelOf(treeOfKeys(c.inserts));
    for (const { key, next, prev } of c.steps) {
      const at = findKey(m, key)!;
      expect(at, `${key} is in the tree`).not.toBeNull();
      const after = hop(m, at, 'forward').to;
      const before = hop(m, at, 'backward').to;
      expect(after === null ? -1 : Number(m.nodes.get(after)!.val), `successor of ${key}`).toBe(next);
      expect(before === null ? -1 : Number(m.nodes.get(before)!.val), `predecessor of ${key}`).toBe(prev);
    }
  });

  it.each(biterCases)('case %i: erase relinks nodes instead of moving keys', (_, c) => {
    if (c.erase === -1) return;
    const m = modelOf(treeOfKeys(c.inserts));
    const kept = c.held === -1 ? null : findKey(m, c.held);
    erase(m, findKey(m, c.erase)!);
    expect(inorder(m).map((id) => Number(m.nodes.get(id)!.val))).toEqual(c.afterErase);
    if (kept !== null) {
      expect(m.nodes.has(kept), 'the held node survives').toBe(true);
      expect(Number(m.nodes.get(kept)!.val), 'and still carries its own key').toBe(c.held);
      const after = hop(m, kept, 'forward').to;
      expect(after === null ? -1 : Number(m.nodes.get(after)!.val)).toBe(c.heldNext);
    }
  });

  it('ends a forward walk at end() and a backward walk at begin()', () => {
    const tree = treeOfKeys([50, 30, 70, 20, 40, 60, 80]);
    const fwd = run(walkTrace(tree, 'forward')).map((s) => s.message);
    const back = run(walkTrace(tree, 'backward')).map((s) => s.message);
    expect(fwd.some((m) => m.includes('итераторът става end()'))).toBe(true);
    expect(fwd.some((m) => m.includes('--begin()'))).toBe(false);
    expect(back.some((m) => m.includes('--begin() е undefined behavior'))).toBe(true);
    expect(back.some((m) => m.includes('итераторът става end()'))).toBe(false);
  });

  it('walks a tree with one node and an empty tree without tripping', () => {
    for (const dir of ['forward', 'backward'] as const) {
      expect(walked(run(walkTrace(treeOfKeys([7]), dir)))).toEqual(['7']);
      expect(walked(run(walkTrace(treeOfKeys([]), dir)))).toEqual([]);
    }
  });

  it('leaves the stack iterator holding a freed node, and the parent one unharmed', () => {
    const keys = [50, 30, 70, 20, 40, 60, 80];
    const stale = run(mutateTrace(treeOfKeys(keys), 50, 'stack'));
    expect(stale.some((s) => s.kind === 'error')).toBe(true);
    expect(stale.some((s) => s.message.includes('висящ указател'))).toBe(true);

    const safe = run(mutateTrace(treeOfKeys(keys), 50, 'parent'));
    expect(safe.some((s) => s.kind === 'error')).toBe(false);
    expect(safe[safe.length - 1].out.map(Number)).toEqual([20, 30, 40, 60, 70, 80]);

    const lucky = run(mutateTrace(treeOfKeys(keys), 60, 'stack'));
    expect(lucky.some((s) => s.kind === 'error')).toBe(false);
    expect(lucky.some((s) => s.message.includes('по случайност'))).toBe(true);
  });

  it('hands back the next element when the held node is the one erased', () => {
    const steps = run(mutateTrace(treeOfKeys([50, 30, 70, 20, 40, 60, 80]), 40, 'parent'));
    expect(steps.some((s) => s.message.includes('erase(it)'))).toBe(true);
    expect(steps[steps.length - 1].out.map(Number)).toEqual([20, 30, 50, 60, 70, 80]);
  });

  it('says plainly when the key to erase is not there', () => {
    const steps = run(mutateTrace(treeOfKeys([5, 3, 8]), 99, 'parent'));
    expect(steps.some((s) => s.message.includes('няма в дървото'))).toBe(true);
    expect(steps[steps.length - 1].out.map(Number)).toEqual([3, 5, 8]);
  });
});
