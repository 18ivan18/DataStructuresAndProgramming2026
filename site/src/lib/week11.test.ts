import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { bitsDiff, courseHash, fnv1a, hashAll, hex, sha256, stdHash, utf8 } from './hashfn';
import {
  contains,
  CHAIN_ALPHA,
  clusterBreakTrace,
  TOMB,
  emptyHash,
  getTrace,
  hashFrom,
  hashOf,
  hashText,
  keysOf,
  mix,
  parseKeys,
  put,
  putTrace,
  remove,
  removeTrace,
  tableOf,
  type HashMode,
  type HashModel,
  type HashStep,
} from './hash';
import {
  alienTrace,
  anagramsTrace,
  commonWordTrace,
  direction,
  groupAnagrams,
  lengthOfLongestSubstring,
  longestTrace,
  maxPoints,
  parsePoints,
  pointsTrace,
  type Point,
  containsNearbyDuplicate,
  isAlienSorted,
  mostCommonWord,
  nearbyTrace,
  twoSum,
  twoSumTrace,
  wordsOf,
  type TaskStep,
} from './week11';
import cpp from './__fixtures__/cpp.json';

const hashCases = cpp.week11hash.map((c, i) => [i, c.mode, c] as const);
const tasks = cpp.week11tasks;
const last = <T>(steps: T[]): T => steps[steps.length - 1];
const state = (md: HashModel) => ({ m: md.m, n: md.n, table: tableOf(md) });

describe('both hash tables agree with SeparateChainingHashST.cpp and LinearProbingHashST.cpp', () => {
  it.each(hashCases)('case %i (%s): every put and every remove, without a trace', (_, mode, c) => {
    const md = emptyHash(mode as HashMode);
    c.keys.forEach((key, i) => {
      if (c.puts[i]) put(md, key);
      else remove(md, key);
      expect(state(md), `${c.puts[i] ? 'put' : 'remove'}(${key}), op ${i}`).toEqual(c.after[i]);
    });
  });

  it.each(hashCases)('case %i (%s): the traces leave the same table behind', (_, mode, c) => {
    const md = emptyHash(mode as HashMode);
    c.keys.forEach((key, i) => {
      const steps = [...(c.puts[i] ? putTrace(md, key) : removeTrace(md, key))];
      expect(state(md), `${c.puts[i] ? 'put' : 'remove'}(${key}), op ${i}`).toEqual(c.after[i]);
      const end = last(steps);
      expect(end.n).toBe(md.n);
      expect(end.m).toBe(md.m);
      expect(end.table).toEqual(md.table.map((b) => b.map(String)));
    });
  });

  it('mixes the high bits in, so multiples of 16 do not all land in bucket 0', () => {
    for (let k = 0; k < 16; k++) expect(mix(k)).toBe(k);
    expect(hashOf(16, 4)).toBe(1);
    expect(new Set([16, 32, 48, 64].map((k) => hashOf(k, 4))).size).toBe(4);
    expect(new Set([16, 32, 48, 64].map((k) => k & 3)).size).toBe(1);
    expect(hashText(5, 4)).toBe('hash(5) = 5 & 3 = 1');
    expect(hashText(16, 4)).toContain('= 17, 17 & 3 = 1');
  });

  it('keeps the load low: at most half full with probing, at most ten per bucket with chaining', () => {
    const probe = hashFrom('probe', parseKeys('0..99', 100));
    expect(probe.n).toBe(100);
    expect(probe.n * 2).toBeLessThanOrEqual(probe.m);
    const chain = hashFrom('chain', parseKeys('0..99', 100));
    expect(chain.n).toBe(100);
    expect(chain.n).toBeLessThanOrEqual(10 * chain.m);
    expect(keysOf(chain).sort((a, b) => a - b)).toEqual(parseKeys('0..99', 100));
  });
});

describe('what the traces say', () => {
  const kinds = (steps: HashStep[]) => steps.map((s) => s.kind);

  it('walks the chain of a bucket and appends at the end', () => {
    const md = hashFrom('chain', [1, 5]);
    const steps = [...putTrace(md, 9)];
    expect(kinds(steps)).toEqual(['hash', 'call', 'visit', 'visit', 'ok']);
    expect(last(steps).message).toContain('Колизия');
    expect(md.table[1]).toEqual([1, 5, 9]);
  });

  it('does not count a key twice', () => {
    for (const mode of ['chain', 'probe'] as const) {
      const md = hashFrom(mode, [1, 5]);
      const steps = [...putTrace(md, 5)];
      expect(last(steps).message).toContain('презаписваме');
      expect(md.n).toBe(2);
    }
  });

  it('probes past taken slots and stops a search at the first empty one', () => {
    const md = hashFrom('probe', [1]);
    put(md, 5);
    expect(tableOf(md)).toEqual([null, 1, 5, null]);
    const miss = [...getTrace(md, 9)];
    expect(kinds(miss)).toEqual(['hash', 'call', 'visit', 'visit', 'error']);
    expect(last(miss).at).toBe(3);
    expect(last(miss).probed).toEqual([1, 2]);
    expect(last(miss).message).toContain('празна');
  });

  it('puts the rest of the cluster back after a remove', () => {
    const cluster = hashFrom('probe', [9]);
    for (const k of [17, 2, 25]) put(cluster, k);
    const before = tableOf(cluster);
    const steps = [...removeTrace(cluster, 9)];
    expect(steps.some((s) => s.kind === 'move')).toBe(true);
    expect(steps.find((s) => s.kind === 'push')!.message).toContain('клъстерът се къса');
    expect(contains(cluster, 9)).toBe(false);
    for (const k of [17, 2, 25]) expect(contains(cluster, k), `${k} is still found`).toBe(true);
    expect(tableOf(cluster)).not.toEqual(before);
  });

  it('announces a resize and rehashes every key', () => {
    const md = hashFrom('probe', [0, 1]);
    const steps = [...putTrace(md, 2)];
    expect(steps[0].kind).toBe('push');
    expect(steps[0].message).toContain('resize(8)');
    expect(steps[1].fresh).toEqual(['0', '1']);
    expect(md.m).toBe(8);

    const chain = hashFrom('chain', parseKeys('0..39'));
    expect(chain.m).toBe(4);
    const grow = [...putTrace(chain, 40)];
    expect(grow[0].message).toContain('10·m');
    expect(chain.m).toBe(8);
  });

  it('refuses nothing it cannot find, and says so', () => {
    for (const mode of ['chain', 'probe'] as const) {
      const md = hashFrom(mode, [1, 2, 3]);
      const steps = [...removeTrace(md, 42)];
      expect(steps.some((s) => s.kind === 'error')).toBe(true);
      expect(md.n).toBe(3);
    }
  });

  it('reads ranges and lists of keys', () => {
    expect(parseKeys('1..4, 9')).toEqual([1, 2, 3, 4, 9]);
    expect(parseKeys('3..1')).toEqual([3, 2, 1]);
    expect(parseKeys('-2 7')).toEqual([-2, 7]);
    expect(parseKeys('16..64:16')).toEqual([16, 32, 48, 64]);
    expect(parseKeys('0..1000')).toHaveLength(64);
  });
});

describe('the hash functions of the playground', () => {
  const h = (t: string) => stdHash(utf8(t));
  it('match published values', () => {
    // FNV-1a test vectors, and SHA-256 of "" and "abc" from FIPS 180-4.
    expect(fnv1a(utf8(''))).toBe(0x811c9dc5);
    expect(fnv1a(utf8('a'))).toBe(0xe40c292c);
    expect(fnv1a(utf8('foobar'))).toBe(0xbf9cf968);
    expect(hex(sha256(utf8('')))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(hex(sha256(utf8('abc')))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    // std::hash<std::string> printed by g++ (libstdc++, 64-bit).
    expect(h('')).toBe(6142509188972423790n);
    expect(h('hello')).toBe(2762169579135187400n);
  });

  it('agree with node:crypto on SHA-256 for every length around the block boundaries', () => {
    for (let n = 0; n < 140; n++) {
      const text = 'аb'.repeat(n).slice(0, n);
      expect(hex(sha256(utf8(text)))).toBe(createHash('sha256').update(text, 'utf8').digest('hex'));
    }
  });

  it('show the avalanche effect, and its absence in std::hash<int>', () => {
    const [a, b] = [hashAll('ivan1'), hashAll('ivan2')];
    for (const id of ['fnv', 'sha', 'std'] as const) {
      const x = a.find((r) => r.id === id)!;
      const y = b.find((r) => r.id === id)!;
      expect(bitsDiff(x.bytes, y.bytes)).toBeGreaterThan(x.bytes.length);
    }
    const [i16, i32] = [hashAll('16'), hashAll('32')].map((rows) => rows.find((r) => r.id === 'int')!);
    expect(i16.value).toBe(16n);
    expect(bitsDiff(i16.bytes, i32.bytes)).toBe(2);
    expect(hashAll('-1').find((r) => r.id === 'int')!.value).toBe((1n << 64n) - 1n);
    expect(hashAll('ivan').some((r) => r.id === 'int')).toBe(false);
  });

  it('feeds the course hash with the low 32 bits as a signed int', () => {
    expect(courseHash(16n, 4)).toEqual({ h: 16, mixed: 17, index: 1 });
    for (const k of [0, 13, 16, 64, 1000, -7]) expect(courseHash(BigInt.asUintN(64, BigInt(k)), 16).index).toBe(hashOf(k, 16));
    const c = courseHash(h('hello'), 8);
    expect(c.h).toBe(Number(BigInt.asIntN(32, h('hello'))));
    expect(c.index).toBe(mix(c.h) & 7);
  });
});

describe('the hash step, the hash function and the cluster that breaks', () => {
  it('shows the hash before it walks, and keeps the key in every step of the walk', () => {
    const md = hashFrom('chain', [1, 9]);
    const steps = [...putTrace(md, 17)];
    expect(steps[0].kind).toBe('hash');
    expect(steps[0].at).toBeNull();
    expect(steps[0].hash).toEqual({ key: '17', parts: [['std::hash<int>', '17'], ['смесване', '16'], ['& 3', '0']], index: 0 });
    expect(steps.filter((s) => s.kind !== 'ok').every((s) => s.key === '17')).toBe(true);
    expect(last(steps).fresh).toEqual(['17']);
  });

  it('can hash without the mixing, which puts every multiple of 16 in one bucket', () => {
    const masked = hashFrom('chain', [16, 32, 48, 64], CHAIN_ALPHA, 'mask');
    expect(masked.table[0]).toEqual([16, 32, 48, 64]);
    const mixed = hashFrom('chain', [16, 32, 48, 64]);
    expect(Math.max(...mixed.table.map((b) => b.length))).toBeLessThan(4);
    const steps = [...putTrace(masked, 80)];
    expect(steps[0].hash!.parts).toEqual([['std::hash<int>', '80'], ['& 3', '0']]);
    // A resize keeps the function.
    const big = hashFrom('probe', [16, 32, 48], CHAIN_ALPHA, 'mask');
    expect(big.fn).toBe('mask');
    expect(tableOf(big).filter((x) => x !== null)).toEqual([16, 32, 48]);
  });

  it('loses 11 only when the slot of 13 is simply emptied', () => {
    const end = (way: 'naive' | 'tomb' | 'course') => last(clusterBreakTrace(way));
    expect(end('naive').kind).toBe('error');
    expect(end('naive').at).toBe(2);
    expect(end('naive').gone).toBe(3);
    expect(end('tomb').kind).toBe('ok');
    expect(end('tomb').at).toBe(3);
    expect(end('tomb').table[2]).toEqual([TOMB]);
    expect(end('course').kind).toBe('ok');
    expect(end('course').at).toBe(2);
    expect(end('course').table.map((s) => s[0] ?? null).slice(0, 6)).toEqual(['22', '1', '11', '24', '33', null]);
    for (const way of ['naive', 'tomb', 'course'] as const) expect(clusterBreakTrace(way)[0].table.map((s) => s[0] ?? null).slice(0, 7)).toEqual(['22', '1', '13', '11', '24', '33', null]);
  });
});

describe('the resize threshold α of chaining', () => {
  it('is 10 by default, as in the C++ code', () => {
    expect(emptyHash('chain').alpha).toBe(CHAIN_ALPHA);
    expect(hashFrom('chain', parseKeys('0..39')).m).toBe(4);
    expect(hashFrom('chain', parseKeys('0..40')).m).toBe(8);
  });

  it('doubles at n ≥ α·m and halves at n ≤ α/5·m', () => {
    expect(hashFrom('chain', parseKeys('0..3'), 1).m).toBe(4);
    expect(hashFrom('chain', parseKeys('0..4'), 1).m).toBe(8);
    const md = hashFrom('chain', parseKeys('0..20'), 2);
    expect(md.m).toBe(16);
    for (const k of parseKeys('0..14')) remove(md, k);
    // 6 keys left in 16 buckets: 6 ≤ 0.4·16, so the table halved once, to 8 buckets.
    expect(md.m).toBe(8);
    expect(md.alpha).toBe(2);
  });

  it('is what the trace uses and says', () => {
    const md = hashFrom('chain', parseKeys('0..3'), 1);
    const steps = [...putTrace(md, 4)];
    expect(steps[0].message).toContain('α = 1');
    expect(steps.every((s) => s.alpha === 1)).toBe(true);
    expect(md.m).toBe(8);
  });
});

describe('the seven solutions agree with week11/solutions', () => {
  const answer = (steps: TaskStep[]) => last(steps).result;

  it.each(tasks.twoSum.map((c, i) => [i, c] as const))('two sum, case %i', (_, c) => {
    expect(twoSum(c.nums, c.target)).toEqual(c.answer);
    expect(answer([...twoSumTrace(c.nums, c.target)])).toBe(`[${c.answer.join(', ')}]`);
  });

  it.each(tasks.mostCommonWord.map((c, i) => [i, c] as const))('most common word, case %i', (_, c) => {
    expect(mostCommonWord(c.paragraph, c.banned)).toBe(c.answer);
    expect(answer([...commonWordTrace(c.paragraph, c.banned)])).toBe(c.answer);
  });

  it.each(tasks.alien.map((c, i) => [i, c] as const))('alien dictionary, case %i', (_, c) => {
    expect(isAlienSorted(c.words, c.order)).toBe(c.answer);
    expect(answer([...alienTrace(c.words, c.order)])).toBe(String(c.answer));
  });

  it.each(tasks.nearby.map((c, i) => [i, c] as const))('nearby duplicate, case %i', (_, c) => {
    expect(containsNearbyDuplicate(c.nums, c.k)).toBe(c.answer);
    expect(answer([...nearbyTrace(c.nums, c.k)])).toBe(String(c.answer));
  });

  it.each(tasks.anagrams.map((c, i) => [i, c] as const))('group anagrams, case %i', (_, c) => {
    expect(groupAnagrams(c.words)).toEqual(c.answer);
    const shown = `[${c.answer.map((g) => `[${g.map((w) => `"${w}"`).join(',')}]`).join(',')}]`;
    expect(answer([...anagramsTrace(c.words)])).toBe(shown);
  });

  it.each(tasks.longest.map((c, i) => [i, c] as const))('longest substring, case %i', (_, c) => {
    expect(lengthOfLongestSubstring(c.s)).toBe(c.answer);
    expect(answer([...longestTrace(c.s)])).toBe(String(c.answer));
  });

  it.each(tasks.points.map((c, i) => [i, c] as const))('max points on a line, case %i', (_, c) => {
    const pts = c.points as Point[];
    expect(maxPoints(pts)).toBe(c.answer);
    expect(answer([...pointsTrace(pts)])).toBe(String(c.answer));
  });

  it('normalises a direction so that a line has one key', () => {
    expect(direction(2, 4)).toEqual([1, 2]);
    expect(direction(-2, -4)).toEqual([1, 2]);
    expect(direction(0, -5)).toEqual([0, 1]);
    expect(direction(-3, 0)).toEqual([1, 0]);
    expect(direction(3, -6)).toEqual([1, -2]);
    expect(Object.is(direction(0, -5)[0], 0)).toBe(true);
  });

  it('shows the window jump only when the earlier occurrence is inside the window', () => {
    const steps = [...longestTrace('abba')];
    expect(steps.filter((s) => s.bad.length)).toHaveLength(1);
    expect(steps.some((s) => s.message.includes('вече не е в него'))).toBe(true);
  });

  it('marks the best line at the end of task 7, and reads distinct points', () => {
    const steps = [...pointsTrace([[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]])];
    expect(last(steps).matched.sort()).toEqual([1, 3, 4, 5]);
    expect(parsePoints('1 1, 2 2, 1 1, 3')).toEqual([[1, 1], [2, 2]]);
  });

  it('splits words the way the solution does', () => {
    expect(wordsOf("Bob hit a ball, the hit BALL flew far after it was hit.")).toEqual(['bob', 'hit', 'a', 'ball', 'the', 'hit', 'ball', 'flew', 'far', 'after', 'it', 'was', 'hit']);
    expect(wordsOf("it's")).toEqual(['it', 's']);
  });

  it('remembers only the last index of each value in task 4', () => {
    const steps = [...nearbyTrace([1, 0, 1, 1], 1)];
    expect(steps.some((s) => s.kind === 'push' && s.bad.length === 1)).toBe(true);
    expect(answer(steps)).toBe('true');
    expect(last(steps).matched).toEqual([2, 3]);
  });

  it('stops at the first pair out of order in task 3', () => {
    const steps = [...alienTrace(['word', 'world', 'row'], 'worldabcefghijkmnpqstuvxyz')];
    expect(answer(steps)).toBe('false');
    expect(last(steps).bad).toEqual([0, 1]);
    const short = [...alienTrace(['apple', 'app'], 'abcdefghijklmnopqrstuvwxyz')];
    expect(short.some((s) => s.message.includes('по-дълга'))).toBe(true);
  });
});

describe('the week 11 widgets render', () => {
  it('renders every widget and the deck without throwing', async () => {
    const { createElement } = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const HashTrace = (await import('../components/HashTrace')).default;
    const HashPlayground = (await import('../components/HashPlayground')).default;
    const Task = (await import('../components/Week11TaskTrace')).default;
    const Deck = (await import('../components/Week11Deck')).default;
    const { HashTableView } = await import('../components/HashTableView');
    expect(renderToStaticMarkup(createElement(HashTrace, { mode: 'chain' }))).toContain('ht-buckets');
    expect(renderToStaticMarkup(createElement(HashTrace, { mode: 'probe', fixed: true }))).toContain('ht-slots');
    expect(renderToStaticMarkup(createElement(HashPlayground))).toContain('hp-table');
    const { PointsPlot } = await import('../components/Week11TaskTrace');
    for (const pts of [[[1, 1], [3, 2], [5, 3], [4, 1], [2, 3], [1, 4]], [[0, 0], [94911151, 94911150], [94911152, 94911151]], [[2, 1]]] as Point[][]) {
      for (const step of pointsTrace(pts)) expect(renderToStaticMarkup(createElement(PointsPlot, { step }))).toContain('mp-pt');
    }
    const ClusterBreak = (await import('../components/ClusterBreak')).default;
    expect(renderToStaticMarkup(createElement(ClusterBreak))).toContain('ht-slots');
    for (const way of ['naive', 'tomb', 'course'] as const) for (const step of clusterBreakTrace(way)) renderToStaticMarkup(createElement(HashTableView, { step, stats: false }));
    const hashed = renderToStaticMarkup(createElement(HashTableView, { step: [...putTrace(hashFrom('chain', [1, 5]), 9)][0] }));
    expect(hashed).toContain('ht-calc');
    for (const task of ['alien', 'twosum', 'word', 'anagrams', 'nearby', 'longest', 'points'] as const) expect(renderToStaticMarkup(createElement(Task, { task }))).toContain('tape');
    expect(renderToStaticMarkup(createElement(Deck, { notes: '/w/', quiz: '/q/' }))).toContain('Хеш таблици');
    // Every step of every preset-like run renders.
    const md = hashFrom('probe', [1, 9, 17, 25]);
    for (const step of [...removeTrace(md, 9), ...putTrace(md, 2), ...getTrace(md, 99)]) renderToStaticMarkup(createElement(HashTableView, { step }));
    const ch = hashFrom('chain', parseKeys('0..39'));
    for (const step of [...putTrace(ch, 40), ...removeTrace(ch, 3)]) renderToStaticMarkup(createElement(HashTableView, { step }));
  });
});
