import { describe, expect, it } from 'vitest';
import { week02Quiz } from '../data/quizzes/week02';
import { week03Quiz } from '../data/quizzes/week03';
import { week04Quiz } from '../data/quizzes/week04';
import { week05Quiz } from '../data/quizzes/week05';
import { week06Quiz } from '../data/quizzes/week06';
import { week07Quiz } from '../data/quizzes/week07';
import { week09Quiz } from '../data/quizzes/week09';
import { week10Quiz } from '../data/quizzes/week10';
import { week11Quiz } from '../data/quizzes/week11';
import { bitsDiff, hashAll } from './hashfn';
import { hashFrom, put as hashPut } from './hash';
import { containsNearbyDuplicate, groupAnagrams, lengthOfLongestSubstring, twoSum } from './week11';
import { avlFrom, insertTrace as avlInsert, parseKeys as avlKeys } from './avl';
import { bstFromInsertions } from './bst';
import { blackHeight, heightOfRb, insertTrace as rbInsert, keysInOrder, levelTokens as rbTokens, rbFrom } from './rb';
import { type ArrayStackState, type StackOp, applyOp, emptyStack, runOps } from './arrayStack';
import { loopTrace, parseCells } from './iter';
import { type DoublyOp, runDoublyOp } from './doubly';
import { type ListOp, type ListState, emptyList, listValues, runOp } from './linked';
import { type RingState, dequeue, emptyRing, enqueue, ringItems } from './queue';
import { depths, giftsTrace, height, isLeaf, levelOrderTrace, parseEdges, parseLevelArray, size, traversalTrace, traversalValues } from './tree';
import {
  type Answers,
  type Part,
  type Quiz,
  gradePart,
  isAnswered,
  parseNumber,
  partId,
  quizParts,
  scoreQuiz,
  scoreSkills,
  weakestSkill,
} from './quiz';

const mc: Part = { kind: 'mc', question: 'q', points: 4, options: ['a', 'b', 'c'], answer: 1 };
const multi: Part = { kind: 'multi', question: 'q', points: 3, options: ['a', 'b', 'c'], answer: [0, 2] };
const rows: Part = {
  kind: 'rows',
  question: 'q',
  points: 4,
  options: ['x', 'y'],
  rows: [
    { label: 'r1', answer: 0 },
    { label: 'r2', answer: 1 },
    { label: 'r3', answer: 0 },
    { label: 'r4', answer: 1 },
  ],
};
const num: Part = { kind: 'num', question: 'q', points: 2, answer: 6 };
const seq: Part = { kind: 'seq', question: 'q', points: 5, tokens: ['1', '3', '4', '7'], answer: ['7', '4', '1'] };

const allCorrect = (quiz: Quiz): Answers =>
  Object.fromEntries(
    quizParts(quiz).map(({ id, part }) => {
      switch (part.kind) {
        case 'mc':
          return [id, part.answer];
        case 'multi':
          return [id, part.answer];
        case 'rows':
          return [id, Object.fromEntries(part.rows.map((row, i) => [i, row.answer]))];
        case 'num':
          return [id, String(part.answer)];
        case 'seq':
          return [id, part.answer];
      }
    }),
  );

describe('grading one part', () => {
  it('scores a single choice all or nothing', () => {
    expect(gradePart(mc, 1)).toMatchObject({ got: 4, correct: true, answered: true });
    expect(gradePart(mc, 0)).toMatchObject({ got: 0, correct: false, answered: true });
    expect(gradePart(mc, undefined)).toMatchObject({ got: 0, answered: false });
  });

  it('wants the exact set for select-all, in any order', () => {
    expect(gradePart(multi, [2, 0]).got).toBe(3);
    expect(gradePart(multi, [0]).got).toBe(0);
    expect(gradePart(multi, [0, 1, 2]).got).toBe(0);
  });

  it('gives rows partial credit per row', () => {
    expect(gradePart(rows, { 0: 0, 1: 1, 2: 0, 3: 1 })).toMatchObject({ got: 4, correct: true, rowsRight: 4 });
    expect(gradePart(rows, { 0: 0, 1: 0, 2: 0, 3: 1 })).toMatchObject({ got: 3, correct: false, rowsRight: 3 });
    expect(gradePart(rows, {})).toMatchObject({ got: 0, answered: false, rowsRight: 0 });
  });

  it('accepts a decimal comma and rejects anything but a number', () => {
    expect(parseNumber('6')).toBe(6);
    expect(parseNumber(' 2,5 ')).toBe(2.5);
    expect(parseNumber('−3')).toBe(-3);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('шест')).toBeNull();
    expect(parseNumber('6 т.')).toBeNull();
    expect(gradePart(num, '6').got).toBe(2);
    expect(gradePart(num, '6.0').got).toBe(2);
    expect(gradePart(num, '7').got).toBe(0);
  });

  it('honours a tolerance when the part asks for one', () => {
    const loose: Part = { ...num, kind: 'num', answer: 2.5, tolerance: 0.1 };
    expect(gradePart(loose, '2,55').got).toBe(2);
    expect(gradePart(loose, '2,8').got).toBe(0);
  });

  it('wants the sequence in order and complete', () => {
    expect(gradePart(seq, ['7', '4', '1']).got).toBe(5);
    expect(gradePart(seq, ['7', '1', '4']).got).toBe(0);
    expect(gradePart(seq, ['7', '4']).got).toBe(0);
    expect(isAnswered(seq, [])).toBe(false);
  });

  it('counts a part answered only once every row has a choice', () => {
    expect(isAnswered(rows, { 0: 0, 1: 1, 2: 0 })).toBe(false);
    expect(isAnswered(rows, { 0: 0, 1: 1, 2: 0, 3: 1 })).toBe(true);
    expect(isAnswered(num, ' ')).toBe(false);
  });
});

describe.each([
  ['week 2', week02Quiz],
  ['week 3', week03Quiz],
  ['week 4', week04Quiz],
  ['week 5', week05Quiz],
  ['week 6', week06Quiz],
  ['week 7', week07Quiz],
  ['week 9', week09Quiz],
  ['week 10', week10Quiz],
  ['week 11', week11Quiz],
])('the %s quiz', (_name, quiz) => {
  it('gives every task a known skill and at least one part', () => {
    const ids = new Set(quiz.skills.map((s) => s.id));
    for (const task of quiz.tasks) {
      expect(ids.has(task.skill), task.id).toBe(true);
      expect(task.parts.length, task.id).toBeGreaterThan(0);
      expect(task.explain.length, task.id).toBeGreaterThan(0);
    }
  });

  it('keeps task and part ids unique', () => {
    const tasks = quiz.tasks.map((t) => t.id);
    const parts = quizParts(quiz).map((p) => p.id);
    expect(new Set(tasks).size).toBe(tasks.length);
    expect(new Set(parts).size).toBe(parts.length);
  });

  it('points at answers that exist', () => {
    for (const { id, part } of quizParts(quiz)) {
      expect(part.points, id).toBeGreaterThan(0);
      if (part.kind === 'mc') expect(part.options[part.answer], id).toBeDefined();
      if (part.kind === 'multi') {
        expect(part.answer.length, id).toBeGreaterThan(0);
        for (const i of part.answer) expect(part.options[i], id).toBeDefined();
      }
      if (part.kind === 'rows') for (const row of part.rows) expect(part.options[row.answer], row.label).toBeDefined();
      if (part.kind === 'seq') for (const token of part.answer) expect(part.tokens, id).toContain(token);
    }
  });

  it('uses every skill it declares', () => {
    const used = new Set(quiz.tasks.map((t) => t.skill));
    for (const skill of quiz.skills) expect(used.has(skill.id), skill.id).toBe(true);
  });

  it('scores a full sheet as full marks and an empty one as zero', () => {
    const full = scoreQuiz(quiz, allCorrect(quiz));
    expect(full.got).toBe(full.max);
    expect(full.answered).toBe(full.total);
    expect(weakestSkill(scoreSkills(quiz, allCorrect(quiz)))).toBeNull();

    const empty = scoreQuiz(quiz, {});
    expect(empty.got).toBe(0);
    expect(empty.answered).toBe(0);
    expect(empty.max).toBe(full.max);
  });

  it('names the skill with the lowest share as the weakest', () => {
    const answers = allCorrect(quiz);
    const dropped = quiz.tasks.find((t) => t.parts.length === 1 && t.parts[0].kind === 'mc')!;
    delete answers[partId(dropped.id, 0)];
    expect(weakestSkill(scoreSkills(quiz, answers))!.skill.id).toBe(dropped.skill);
  });

  it('splits the points across skills without losing any', () => {
    const skills = scoreSkills(quiz, allCorrect(quiz));
    const total = scoreQuiz(quiz, {});
    expect(skills.reduce((sum, s) => sum + s.max, 0)).toBe(total.max);
  });
});

const taskIn = (quiz: Quiz, id: string) => quiz.tasks.find((t) => t.id === id)!;
const task = (id: string) => taskIn(week02Quiz, id);
const task3 = (id: string) => taskIn(week03Quiz, id);
const task4 = (id: string) => taskIn(week04Quiz, id);
const task5 = (id: string) => taskIn(week05Quiz, id);
const task6 = (id: string) => taskIn(week06Quiz, id);
const task7 = (id: string) => taskIn(week07Quiz, id);

const numIn = (quiz: Quiz, taskId: string, index: number): number => {
  const part = taskIn(quiz, taskId).parts[index];
  if (part.kind !== 'num') throw new Error(`${taskId}.${index} is ${part.kind}, not num`);
  return part.answer;
};
const numAnswer = (taskId: string, index: number): number => numIn(week02Quiz, taskId, index);

const pushes = (n: number): StackOp[] => Array.from({ length: n }, (_, i) => ({ kind: 'push', value: i + 1 }) as StackOp);

function reachableStates(maxItems: number): Set<string> {
  const key = (s: ArrayStackState): string => `${s.items.length}:${s.capacity}`;
  const seen = new Set([key(emptyStack())]);
  const queue: ArrayStackState[] = [emptyStack()];
  while (queue.length) {
    const state = queue.shift()!;
    const steps: StackOp[] = state.items.length < maxItems ? [{ kind: 'push', value: 1 }] : [];
    if (state.items.length) steps.push({ kind: 'pop' });
    for (const step of steps) {
      const next = applyOp(state, step).state;
      if (seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  return seen;
}

describe('the answers agree with the simulated ArrayStack', () => {
  it('about the ninth push', () => {
    const ninth = runOps(pushes(9)).at(-1)!;
    expect(ninth.resize!.copied).toBe(numAnswer('amortized-resize', 0));
    expect(ninth.state.capacity).toBe(numAnswer('amortized-resize', 1));
    expect(ninth.cost).toBe(numAnswer('amortized-resize', 2));
  });

  it('about a thousand pushes', () => {
    const run = runOps(pushes(1000));
    expect(run.reduce((sum, r) => sum + (r.resize?.copied ?? 0), 0)).toBe(numAnswer('amortized-count', 0));
    expect(run.at(-1)!.state.capacity).toBe(numAnswer('amortized-count', 1));
    expect(run.findIndex((r) => r.state.capacity === 32) + 1).toBe(numAnswer('amortized-count', 2));
  });

  it('about which (n, capacity) states a push/pop sequence can reach', () => {
    const states = task('read-states').parts[0];
    if (states.kind !== 'rows') throw new Error('read-states should be a rows part');
    const seen = reachableStates(40);
    for (const row of states.rows) {
      const [, n, capacity] = row.label.match(/n = (\d+).*capacity = (\d+)/)!;
      expect(seen.has(`${n}:${capacity}`) ? 0 : 1, row.label).toBe(row.answer);
    }
  });

  it('about what the pops of task „Какво връщат pop-овете“ return', () => {
    const ops: StackOp[] = [
      { kind: 'push', value: 3 },
      { kind: 'push', value: 7 },
      { kind: 'pop' },
      { kind: 'push', value: 1 },
      { kind: 'push', value: 4 },
      { kind: 'pop' },
      { kind: 'pop' },
    ];
    const run = runOps(ops);
    const popped = run.filter((r) => r.popped !== null).map((r) => String(r.popped));
    const [order, left] = task('lifo-pops').parts;
    if (order.kind !== 'seq' || left.kind !== 'num') throw new Error('lifo-pops should be a seq and a num');
    expect(popped).toEqual(order.answer);
    expect(run.at(-1)!.state.items.length).toBe(left.answer);
  });
});

describe('the week 6 answers agree with the code they are about', () => {
  it('about how many pointer hops indexing a thousand elements costs', () => {
    const values = Array.from({ length: 1000 }, (_, i) => i + 1);
    const byIndex = values.reduce((sum, _, i) => sum + i, 0);
    const [indexed, once] = task6('cost-indexing').parts;
    if (indexed.kind !== 'num' || once.kind !== 'num') throw new Error('cost-indexing should be two nums');
    expect(byIndex).toBe(indexed.answer);
    expect(values.length - 1).toBe(once.answer);
  });

  it('about the smallest and largest n a ring of capacity 32 can hold', () => {
    let s = emptyRing();
    const seen = new Set<number>();
    for (let i = 1; i <= 40; i++) {
      s = enqueue(s, i).state;
      if (s.cells.length === 32) seen.add(s.n);
    }
    while (s.n > 0) {
      s = dequeue(s).state;
      if (s.cells.length === 32) seen.add(s.n);
    }
    const [low, high] = task6('inv-ring').parts;
    if (low.kind !== 'num' || high.kind !== 'num') throw new Error('inv-ring should be two nums');
    expect(Math.min(...seen)).toBe(low.answer);
    expect(Math.max(...seen)).toBe(high.answer);
  });

  it('about where the slow pointer of the middle-finding loop stops', () => {
    const middle = (n: number): number => {
      let slow = 0;
      for (let fast = 0; fast < n && fast + 1 < n; fast += 2) slow++;
      return slow;
    };
    const [six, seven] = task6('tech-middle').parts;
    if (six.kind !== 'num' || seven.kind !== 'num') throw new Error('tech-middle should be two nums');
    expect(middle(6)).toBe(six.answer);
    expect(middle(7)).toBe(seven.answer);
  });

  it('about the order of the four lines of the reversal loop', () => {
    const order = task6('ptr-reverse').parts[0];
    if (order.kind !== 'seq') throw new Error('ptr-reverse should be a seq');
    const values = [1, 2, 3, 4, 5];
    const next: (number | null)[] = values.map((_, i) => (i + 1 < values.length ? i + 1 : null));
    let prev: number | null = null;
    let cur: number | null = 0;
    let saved: number | null = null;
    while (cur !== null) {
      for (const line of order.answer) {
        if (line === 'next = cur->next') saved = next[cur!];
        else if (line === 'cur->next = prev') next[cur!] = prev;
        else if (line === 'prev = cur') prev = cur;
        else cur = saved;
      }
    }
    const out: number[] = [];
    for (let at = prev; at !== null; at = next[at]) out.push(values[at]);
    expect(out).toEqual([...values].reverse());
  });
});

describe('the week 3 answers agree with the simulated ArrayQueue', () => {
  const filled = (count: number): RingState => Array.from({ length: count }, (_, i) => i + 1).reduce((s, v) => enqueue(s, v).state, emptyRing());

  it('about what the traced calls return', () => {
    let s = enqueue(enqueue(emptyRing(), 1).state, 2).state;
    const returned: string[] = [];
    const first = dequeue(s);
    returned.push(String(first.value));
    s = enqueue(first.state, 3).state;
    const peeked = ringItems(s)[0];
    const second = dequeue(s);
    returned.push(String(second.value));
    const [order, peek] = task3('fifo-order').parts;
    if (order.kind !== 'seq' || peek.kind !== 'num') throw new Error('fifo-order should be a seq and a num');
    expect(returned).toEqual(order.answer);
    expect(peeked).toBe(peek.answer);
  });

  it('about where the end wraps round to', () => {
    let s = filled(8);
    for (let i = 0; i < 3; i++) s = dequeue(s).state;
    const [first, cells] = task3('ring-wrap').parts;
    if (first.kind !== 'num' || cells.kind !== 'multi') throw new Error('ring-wrap should be a num and a multi');
    expect(s.first).toBe(first.answer);
    const landed: number[] = [];
    for (const value of [9, 10, 11]) {
      const r = enqueue(s, value);
      landed.push(r.index);
      s = r.state;
    }
    expect(cells.answer.map((i) => cells.options[i])).toEqual(landed.map((i) => `\`arr[${i}]\``));
  });

  it('about the ring unrolling when it grows', () => {
    let s = filled(8);
    for (let i = 0; i < 3; i++) s = dequeue(s).state;
    for (const value of [9, 10, 11]) s = enqueue(s, value).state;
    expect([s.n, s.cells.length, s.first]).toEqual([8, 8, 3]); // the state the task describes
    const grown = enqueue(s, 12);
    const [capacity, first, index] = task3('ring-grow').parts;
    if (capacity.kind !== 'num' || first.kind !== 'num' || index.kind !== 'num') throw new Error('ring-grow should be three nums');
    expect(grown.state.cells.length).toBe(capacity.answer);
    expect(grown.state.first).toBe(first.answer);
    expect(grown.index).toBe(index.answer);
  });

  it('about how much a thousand enqueues copy', () => {
    let s = emptyRing();
    let copied = 0;
    for (let i = 1; i <= 1000; i++) {
      const r = enqueue(s, i);
      if (r.resize) copied += s.n; // resize moves the live elements, nothing else
      s = r.state;
    }
    const [capacity, moved] = task3('ring-amortized').parts;
    if (capacity.kind !== 'num' || moved.kind !== 'num') throw new Error('ring-amortized should be two nums');
    expect(s.cells.length).toBe(capacity.answer);
    expect(copied).toBe(moved.answer);
  });

  it('about which (n, capacity, first) states enqueue and dequeue can reach', () => {
    const key = (s: RingState): string => `${s.n}:${s.cells.length}:${s.first}`;
    const seen = new Set([key(emptyRing())]);
    const queue: RingState[] = [emptyRing()];
    while (queue.length) {
      const state = queue.shift()!;
      const steps = [...(state.n < 20 ? [enqueue(state, 1).state] : []), ...(state.n > 0 ? [dequeue(state).state] : [])];
      for (const next of steps) {
        if (seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push(next);
      }
    }
    const states = task3('read-states').parts[0];
    if (states.kind !== 'rows') throw new Error('read-states should be a rows part');
    for (const row of states.rows) {
      const [, n, capacity, first] = row.label.match(/n = (\d+).*capacity = (\d+).*first = (\d+)/)!;
      expect(seen.has(`${n}:${capacity}:${first}`) ? 0 : 1, row.label).toBe(row.answer);
    }
  });
});

describe('the week 4 answers agree with the simulated SinglyLinkedList', () => {
  const run = (ops: ListOp[]): ListState => ops.reduce((state, op) => runOp(state, op).after, emptyList());

  it('about what the list holds after the traced calls', () => {
    const state = run([
      { op: 'pushBack', x: 1 },
      { op: 'pushBack', x: 2 },
      { op: 'pushFront', x: 3 },
      { op: 'insertAt', i: 2, x: 4 },
      { op: 'popFront' },
    ]);
    const [order, found] = task4('pointers-trace').parts;
    if (order.kind !== 'seq' || found.kind !== 'num') throw new Error('pointers-trace should be a seq and a num');
    expect(listValues(state).map(String)).toEqual(order.answer);
    expect(Number(runOp(state, { op: 'find', x: 4 }).returned)).toBe(found.answer);
  });

  it('about how many pointer hops indexing costs', () => {
    const ten = run(Array.from({ length: 10 }, (_, i) => ({ op: 'pushBack', x: i + 1 }) as ListOp));
    const hops = (index: number): number => runOp(ten, { op: 'at', i: index }).steps.at(-1)!.hops;
    expect(hops(3)).toBe(numIn(week04Quiz, 'pointers-hops', 0));
    expect(ten.nodes.map((_, i) => hops(i)).reduce((a, b) => a + b, 0)).toBe(numIn(week04Quiz, 'pointers-hops', 1));
  });
});

describe('the week 5 answers agree with the simulated DoublyLinkedList', () => {
  const run = (ops: DoublyOp[]): ListState => ops.reduce((state, op) => runDoublyOp(state, op).after, emptyList());

  it('about what the list holds after the traced calls', () => {
    const state = run([
      { op: 'pushBack', x: 1 },
      { op: 'pushFront', x: 2 },
      { op: 'insertAt', i: 1, x: 3 },
      { op: 'popBack' },
      { op: 'pushBack', x: 4 },
    ]);
    const [order, found] = task5('pointers-trace').parts;
    if (order.kind !== 'seq' || found.kind !== 'num') throw new Error('pointers-trace should be a seq and a num');
    expect(listValues(state).map(String)).toEqual(order.answer);
    expect(Number(runDoublyOp(state, { op: 'find', x: 3 }).returned)).toBe(found.answer);
  });

  it('about which end nodeAt walks from', () => {
    const ten = run(Array.from({ length: 10 }, (_, i) => ({ op: 'pushBack', x: i + 1 }) as DoublyOp));
    const ends = task5('read-nodeat').parts[0];
    if (ends.kind !== 'rows') throw new Error('read-nodeat should start with a rows part');
    for (const row of ends.rows) {
      const index = Number(row.label.match(/nodeAt\((\d+)\)/)![1]);
      const said = runDoublyOp(ten, { op: 'at', i: index }).steps.find((step) => step.message.includes('затова тръгваме от'))!.message;
      expect(said.includes('от края') ? 1 : 0, row.label).toBe(row.answer);
    }
  });

  it('about how many pointer hops indexing costs', () => {
    const ten = run(Array.from({ length: 10 }, (_, i) => ({ op: 'pushBack', x: i + 1 }) as DoublyOp));
    const hops = (index: number): number => runDoublyOp(ten, { op: 'at', i: index }).steps.at(-1)!.hops;
    expect(hops(7)).toBe(numIn(week05Quiz, 'read-nodeat', 1));
    expect(ten.nodes.map((_, i) => hops(i)).reduce((a, b) => a + b, 0)).toBe(numIn(week05Quiz, 'read-nodeat', 2));
  });
});

describe('the week 7 answers agree with the trees they are about', () => {
  it('about the height, the leaves and the depth it counts', () => {
    const tree = parseLevelArray('3 9 20 null null 15 7');
    expect(numIn(week07Quiz, 'term-count', 0)).toBe(height(tree));
    expect(numIn(week07Quiz, 'term-count', 1)).toBe([...tree.nodes.values()].filter((n) => isLeaf(tree, n.id)).length);
    const seven = [...tree.nodes.values()].find((n) => n.val === '7')!;
    expect(numIn(week07Quiz, 'term-count', 2)).toBe(depths(tree).get(seven.id));
  });

  it('about the three orders on one tree', () => {
    const tree = parseLevelArray('1 2 3 4 5 null 6');
    const [pre, inorder, post] = task7('trav-orders').parts;
    if (pre.kind !== 'seq' || inorder.kind !== 'seq' || post.kind !== 'seq') throw new Error('trav-orders should be three seq parts');
    expect(pre.answer).toEqual(traversalValues(tree, 'pre'));
    expect(inorder.answer).toEqual(traversalValues(tree, 'in'));
    expect(post.answer).toEqual(traversalValues(tree, 'post'));
    for (const part of [pre, inorder, post]) expect([...part.tokens].sort()).toEqual([...part.answer].sort());
  });

  it('about what [1,null,2,3] describes', () => {
    const tree = parseLevelArray('1 null 2 3');
    const rows = task7('repr-read').parts[0];
    if (rows.kind !== 'rows') throw new Error('repr-read should be a rows part');
    const root = tree.nodes.get(tree.root!)!;
    const right = tree.nodes.get(root.kids[1]!)!;
    expect(right.val).toBe('2');
    expect(root.kids[0]).toBeNull();
    expect(right.kids[1]).toBeNull();
    expect(height(tree)).toBe(3);
    expect(traversalValues(tree, 'pre')).toEqual(['1', '2', '3']);
    expect(traversalValues(parseLevelArray('1 2 null 3'), 'pre')).not.toEqual(traversalValues(tree, 'in'));
    expect(rows.rows.map((r) => r.answer)).toEqual([0, 1, 1, 0, 0, 1]);
  });

  it('about what is seen from the right of [1,2,3,4]', () => {
    const steps = [...levelOrderTrace(parseLevelArray('1 2 3 4'), 'right')];
    const seen = steps[steps.length - 1].out;
    expect(seen.length).toBe(numIn(week07Quiz, 'trav-right', 0));
    const which = task7('trav-right').parts[1];
    if (which.kind !== 'mc') throw new Error('trav-right should end with an mc part');
    expect(which.options[which.answer].startsWith(seen[seen.length - 1])).toBe(true);
  });

  it('about the order of the lines of the iterative inorder', () => {
    const order = task7('trav-iter').parts[0];
    if (order.kind !== 'seq') throw new Error('trav-iter should be a seq part');
    expect(order.answer).toEqual(order.tokens);
    const steps = [...traversalTrace(parseLevelArray('4 2 6 1 3 5 7'), 'in', 'iter')];
    const kinds = steps.slice(1, -1).map((s) => s.kind);
    expect(kinds[0]).toBe('push');
    expect(kinds.indexOf('visit')).toBeGreaterThan(0);
    expect(kinds.filter((k) => k === 'visit')).toHaveLength(size(parseLevelArray('4 2 6 1 3 5 7')));
  });

  it('about the gifts of the example in the task', () => {
    const tree = parseEdges('0 1, 0 2, 1 3, 1 4, 1 5, 1 6, 4 7, 7 8');
    const steps = [...giftsTrace(tree)];
    const gifts = steps[steps.length - 1].aux[1].items.map(Number);
    const one = [...tree.nodes.values()].find((n) => n.val === '1')!;
    expect(numIn(week07Quiz, 'rec-gifts', 0)).toBe(Number(steps[steps.length - 1].badges![one.id]));
    expect(numIn(week07Quiz, 'rec-gifts', 1)).toBe(gifts.reduce((a, b) => a + b, 0));
    expect(gifts.reduce((a, b) => a + b, 0)).toBe([...depths(tree).values()].reduce((a, b) => a + b, 0));
  });

  it('about the smallest and the largest height of 100 nodes', () => {
    const n = 100;
    let shortest = 0;
    for (let h = 1; shortest === 0; h++) if (2 ** h - 1 >= n) shortest = h;
    expect(numIn(week07Quiz, 'cost-height', 0)).toBe(shortest);
    expect(numIn(week07Quiz, 'cost-height', 1)).toBe(n);
  });
});

describe('the week 9 numbers match the traces', () => {
  it('about the checks of a loop over four elements', () => {
    const values = parseCells('11 22 33 44');
    const steps = [...loopTrace(values, 'iterator')];
    const checks = steps.filter((step) => step.line === 1 && (step.kind === 'keep' || step.kind === 'ok'));
    expect(numIn(week09Quiz, 'loops-knows', 1)).toBe(checks.length);
    expect(checks.length).toBe(values.length + 1);
  });

  it('about the distances in a vector of seven', () => {
    const values = parseCells('1 2 3 4 5 6 7');
    expect(numIn(week09Quiz, 'random-arith', 0)).toBe(values.length);
    expect(numIn(week09Quiz, 'random-arith', 1)).toBe(values.length - 2);
  });
});

describe('the week 10 answers agree with the trees they are about', () => {
  const task = (id: string) => week10Quiz.tasks.find((t) => t.id === id)!;
  const num = (id: string, index: number): number => {
    const part = task(id).parts[index];
    if (part.kind !== 'num') throw new Error(`${id}.${index} is not a number part`);
    return part.answer;
  };

  it('about the height a sorted insertion order gives a plain BST', () => {
    const degenerate = bstFromInsertions([1, 2, 3, 4, 5, 6, 7]);
    expect(height(degenerate)).toBe(num('why-order', 0));
    expect(height(bstFromInsertions([4, 2, 6, 1, 3, 5, 7]))).toBe(num('why-order', 1));
    expect(Math.ceil(Math.log2(degenerate.nodes.size + 1))).toBe(num('why-order', 1));
  });


  it('about which rotation fixes each of the four AVL cases', () => {
    const rows = task('cases-four').parts[0];
    if (rows.kind !== 'rows') throw new Error('expected a rows part');
    const named: [string, string][] = [
      ['връх +2, ляво дете +1', 'LL'],
      ['връх -2, дясно дете -1', 'RR'],
      ['връх +2, ляво дете -1', 'LR'],
      ['връх -2, дясно дете +1', 'RL'],
    ];
    const keys: Record<string, [string, number]> = {
      LL: ['30 20 40 10 25', 5],
      RR: ['20 10 30 25 40', 50],
      LR: ['30 20 40 10 25', 22],
      RL: ['30 20 40 35 50', 32],
    };
    named.forEach(([label, name], i) => {
      expect(rows.rows[i].label).toBe(label);
      const [built, value] = keys[name];
      const model = avlFrom(avlKeys(built));
      const steps = [...avlInsert(model, value)];
      expect(steps.some((s) => s.message.includes(`случаят ${name}`)), `${label} is ${name}`).toBe(true);
      const rotations = steps.filter((s) => s.message.includes('ротация')).length;
      expect(rotations > 2, `${name} is a double rotation`).toBe(rows.rows[i].answer >= 2);
    });
  });

  it('about the height and the black height of fifteen ascending keys', () => {
    const tree = rbFrom(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(heightOfRb(tree)).toBe(num('rb-invariants', 1));
    expect(blackHeight(tree)).toBe(num('rb-invariants', 2));
    expect(keysInOrder(tree)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
  });

  it('about the order of the three checks put applies', () => {
    const seq = task('llrb-three').parts[0];
    if (seq.kind !== 'seq') throw new Error('expected a seq part');
    const first = rbFrom([10]);
    const one = [...rbInsert(first, 20)];
    expect(one.some((s) => s.message.includes('не допуска червена връзка вдясно'))).toBe(true);

    const second = rbFrom([30, 20]);
    const two = [...rbInsert(second, 10)];
    const rotateAt = two.findIndex((s) => s.message.includes('Две червени една след друга'));
    const flipAt = two.findIndex((s) => s.message.includes('4-възел'));
    expect(rotateAt).toBeGreaterThanOrEqual(0);
    expect(flipAt).toBeGreaterThan(rotateAt);
    expect(seq.answer).toEqual(seq.tokens);
  });

  it('about flipColors moving no pointers at all', () => {
    expect(num('llrb-three', 1)).toBe(0);
    const model = rbFrom([10, 20]);
    const before = rbTokens(model);
    const steps = [...rbInsert(model, 30)];
    expect(steps.some((s) => s.message.includes('без да местим указатели'))).toBe(true);
    expect(rbTokens(model)).toEqual([...before, '30']);
  });
});

describe('the week 11 answers agree with the tables they are about', () => {
  const task = (id: string) => week11Quiz.tasks.find((t) => t.id === id)!;
  const num = (id: string, index: number): number => {
    const part = task(id).parts[index];
    if (part.kind !== 'num') throw new Error(`${id}.${index} is not a number part`);
    return part.answer;
  };

  // The paper table: k mod 11, eleven cells, step 1, no resizing.
  const paper = (keys: number[]) => {
    const table: (number | null)[] = Array(11).fill(null);
    const probes: Record<number, number> = {};
    for (const k of keys) {
      let i = k % 11;
      let tries = 1;
      while (table[i] !== null) {
        i = (i + 1) % 11;
        tries++;
      }
      table[i] = k;
      probes[k] = tries;
    }
    return { table, probes };
  };
  const keys = [22, 1, 13, 11, 24, 33, 18, 42, 31];

  it('about the keys of tasks 4 and 6', () => {
    expect(lengthOfLongestSubstring('abba')).toBe(num('tasks-keys', 1));
    expect(groupAnagrams(['tea', 'aab', 'ate', 'abb'])).toEqual([['tea', 'ate'], ['aab'], ['abb']]);
  });

  it('about the bits of std::hash<int> for 16 and 32', () => {
    const [x, y] = ['16', '32'].map((t) => hashAll(t).find((r) => r.id === 'int')!);
    expect(bitsDiff(x.bytes, y.bytes)).toBe(num('fn-props', 1));
  });

  it('about the chain of bucket 1 and where the table doubles', () => {
    const md = hashFrom('chain', [1, 5, 9, 13, 2]);
    expect(md.table[1]).toHaveLength(num('chain-bucket', 0));
    expect(md.table[1].indexOf(13) + 1).toBe(num('chain-bucket', 1));
    const full = hashFrom('chain', Array.from({ length: num('chain-bucket', 2) }, (_, i) => i));
    expect(full.m).toBe(4);
    hashPut(full, 1000);
    expect(full.m).toBe(8);
  });

  it('about the paper table, the search for 44 and the remove of 13', () => {
    const { table, probes } = paper(keys);
    expect(table.indexOf(33)).toBe(num('probe-paper', 0));
    expect(probes[11]).toBe(num('probe-paper', 1));
    let i = 44 % 11;
    let looked = 1;
    while (table[i] !== null) {
      i = (i + 1) % 11;
      looked++;
    }
    expect(looked).toBe(num('probe-paper', 2));
    const after = paper(keys.filter((k) => k !== 13)).table;
    // Re-inserting the cluster after 13 leaves the same table as never inserting 13 here.
    expect(after.indexOf(33)).toBe(num('probe-delete', 1));
  });

  it('about the load a probing table of 16 takes before it doubles', () => {
    const md = hashFrom('probe', Array.from({ length: num('load-thresholds', 0) }, (_, i) => i * 3));
    expect(md.m).toBe(16);
    hashPut(md, 1000);
    expect(md.m).toBe(16);
    hashPut(md, 1001);
    expect(md.m).toBe(32);
    const alpha = 0.5;
    expect(0.5 * (1 + 1 / (1 - alpha) ** 2)).toBe(num('load-thresholds', 1));
  });

  it('about the two linear-time tasks', () => {
    expect(twoSum([3, 3], 6)).toEqual([0, 1]);
    expect(containsNearbyDuplicate([1, 2, 3, 1, 2, 3], 2) ? 1 : 0).toBe(num('tasks-why', 2));
  });
});

