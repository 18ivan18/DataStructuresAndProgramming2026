/* The seven week 11 tasks as generators of snapshots, written the way week11/solutions/1-7.cpp are:
   one pass over the input with a hash map beside it (task 7: one pass per point).
   src/lib/week11.test.ts runs them on the same
   inputs as the C++ solutions and compares the answers through cpp.json. */

export type TaskKind = 'start' | 'call' | 'visit' | 'push' | 'ok' | 'error';

export interface TaskStep {
  kind: TaskKind;
  message: string;
  /** The input, one token per cell. */
  tape: string[];
  at: number;
  matched: number[];
  bad: number[];
  /** The hash map beside the loop, in the order its keys first went in. */
  map: [string, string][];
  mapTitle: string;
  /** Keys of the map being read or written right now. */
  hot: string[];
  /** The keys of the map that the step has just looked up and not found. */
  miss: string[];
  /** A second, read-only table: the forbidden words, or the letters of the alien alphabet. */
  set?: string[];
  setTitle?: string;
  result?: string;
}

type Look = Partial<Pick<TaskStep, 'at' | 'matched' | 'bad' | 'hot' | 'miss' | 'result'>>;

class Board {
  constructor(
    readonly tape: string[],
    readonly mapTitle: string,
    readonly map = new Map<string, string>(),
    readonly set?: { title: string; items: string[] },
  ) {}

  step(kind: TaskKind, message: string, look: Look = {}): TaskStep {
    return {
      kind,
      message,
      tape: this.tape,
      at: look.at ?? -1,
      matched: look.matched ?? [],
      bad: look.bad ?? [],
      map: [...this.map.entries()],
      mapTitle: this.mapTitle,
      hot: look.hot ?? [],
      miss: look.miss ?? [],
      set: this.set?.items,
      setTitle: this.set?.title,
      result: look.result,
    };
  }
}

/* ---------- task 2: two sum ---------- */

export function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) return [seen.get(complement)!, i];
    seen.set(nums[i], i);
  }
  return [];
}

export function* twoSumTrace(nums: number[], target: number): Generator<TaskStep> {
  const b = new Board(nums.map(String), 'стойност → индекс');
  yield b.step('start', `Търсим две числа със сума ${target}. Вместо да пробваме всяка двойка (O(n²)), помним в хеш таблица всяко число, което сме видели, и индекса му. За всяко ново число питаме таблицата дали е виждала допълнението му.`);
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    const key = String(complement);
    if (b.map.has(key)) {
      const j = Number(b.map.get(key));
      yield b.step('ok', `nums[${i}] = ${nums[i]}, допълнението ${target} - ${nums[i]} = ${complement} е в таблицата с индекс ${j}. Връщаме [${j}, ${i}].`, {
        at: i,
        matched: [j, i],
        hot: [key],
        result: `[${j}, ${i}]`,
      });
      return;
    }
    yield b.step('visit', `nums[${i}] = ${nums[i]}, допълнението ${target} - ${nums[i]} = ${complement} не е в таблицата — O(1) проверка вместо обхождане на всичко досега.`, {
      at: i,
      miss: [key],
    });
    const again = b.map.has(String(nums[i]));
    b.map.set(String(nums[i]), String(i));
    yield b.step(
      'push',
      again ? `hash[${nums[i]}] = ${i}: ${nums[i]} вече беше там, презаписваме индекса с по-новия.` : `hash[${nums[i]}] = ${i}: запомняме числото за следващите.`,
      { at: i, hot: [String(nums[i])] },
    );
  }
  yield b.step('error', `Масивът свърши без двойка със сума ${target}. Връщаме празен вектор.`, { result: '[]' });
}

/* ---------- task 3: the most common word that is not banned ---------- */

/** The words of the paragraph as the solution reads them: runs of Latin letters, in lower case. */
export const wordsOf = (paragraph: string): string[] => paragraph.toLowerCase().match(/[a-z]+/g) ?? [];

export function mostCommonWord(paragraph: string, banned: string[]): string {
  const forbidden = new Set(banned);
  const counts = new Map<string, number>();
  let best = '';
  let bestCount = 0;
  for (const word of wordsOf(paragraph)) {
    if (forbidden.has(word)) continue;
    const count = (counts.get(word) ?? 0) + 1;
    counts.set(word, count);
    if (count > bestCount) {
      bestCount = count;
      best = word;
    }
  }
  return best;
}

export function* commonWordTrace(paragraph: string, banned: string[]): Generator<TaskStep> {
  const words = wordsOf(paragraph);
  const forbidden = new Set(banned);
  const b = new Board(words, 'дума → брой', new Map(), { title: 'забранени (unordered_set)', items: [...forbidden] });
  const bad = words.flatMap((w, i) => (forbidden.has(w) ? [i] : []));
  yield b.step(
    'start',
    `Минаваме веднъж по текста, буква по буква: главните стават малки, а всичко, което не е буква, затваря дума. Получават се ${words.length} думи. Забранените влизат в unordered_set, за да се проверяват за O(1); броят на всяка друга се пази в unordered_map.`,
  );
  let best = '';
  let bestCount = 0;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const seenBad = bad.filter((j) => j <= i);
    if (forbidden.has(word)) {
      yield b.step('error', `„${word}“ е в множеството на забранените — пропускаме я, без да я броим.`, { at: i, bad: seenBad });
      continue;
    }
    const count = Number(b.map.get(word) ?? 0) + 1;
    b.map.set(word, String(count));
    if (count > bestCount) {
      bestCount = count;
      best = word;
      yield b.step('push', `++counts["${word}"] = ${count} — повече от досегашния най-добър, значи „${word}“ води с ${count}.`, { at: i, bad: seenBad, hot: [word], result: best });
    } else {
      yield b.step('visit', `++counts["${word}"] = ${count} — не е повече от ${bestCount} на „${best}“, водачът остава.`, { at: i, bad: seenBad, hot: [word], result: best });
    }
  }
  yield b.step('ok', `Отговорът е „${best}“ с ${bestCount} ${bestCount === 1 ? 'срещане' : 'срещания'}. Водачът се пази по пътя, затова втори обход на таблицата не трябва.`, {
    bad,
    hot: best ? [best] : [],
    result: best,
  });
}

/* ---------- task 1: the alien dictionary ---------- */

export function isAlienSorted(words: string[], order: string): boolean {
  const position = new Map([...order].map((c, i) => [c, i] as const));
  for (let i = 0; i + 1 < words.length; i++) {
    const [a, b] = [words[i], words[i + 1]];
    let j = 0;
    let decided: boolean | null = null;
    while (j < a.length && j < b.length) {
      if (position.get(a[j]) !== position.get(b[j])) {
        decided = position.get(a[j])! < position.get(b[j])!;
        break;
      }
      j++;
    }
    if (decided === null) decided = a.length <= b.length;
    if (!decided) return false;
  }
  return true;
}

export function* alienTrace(words: string[], order: string): Generator<TaskStep> {
  const letters = [...new Set(words.join(''))].sort((x, y) => order.indexOf(x) - order.indexOf(y));
  const b = new Board(words, 'буква → позиция', new Map(), { title: 'азбуката', items: [...order] });
  const unknown = letters.filter((c) => !order.includes(c));
  if (unknown.length) {
    yield b.step('error', `Буквите ${unknown.map((c) => `„${c}“`).join(', ')} ги няма в азбуката — position.at(...) би хвърлило изключение.`);
    return;
  }
  for (const c of letters) b.map.set(c, String(order.indexOf(c)));
  yield b.step(
    'start',
    `Първо пресмятаме позицията на всяка буква в извънземната азбука: position[order[i]] = i. Показани са само буквите, които се срещат в думите. После сравняваме само съседните думи — ако всяка двойка е наредена, цялата редица е наредена.`,
  );
  for (let i = 0; i + 1 < words.length; i++) {
    const [x, y] = [words[i], words[i + 1]];
    const pair = [i, i + 1];
    let j = 0;
    let decided: boolean | null = null;
    while (j < x.length && j < y.length) {
      const [p, q] = [order.indexOf(x[j]), order.indexOf(y[j])];
      if (p !== q) {
        decided = p < q;
        yield b.step(
          decided ? 'visit' : 'error',
          `„${x}“ и „${y}“: първата разлика е на позиция ${j} — „${x[j]}“ (${p}) срещу „${y[j]}“ (${q}). ${decided ? `${p} < ${q}, двойката е наредена.` : `${p} > ${q}, значи „${x}“ > „${y}“.`}`,
          { at: i + 1, matched: decided ? pair : [], bad: decided ? [] : pair, hot: [x[j], y[j]] },
        );
        break;
      }
      yield b.step('call', `„${x}“ и „${y}“: на позиция ${j} и двете са „${x[j]}“ — още не знаем, продължаваме.`, { at: i + 1, matched: pair, hot: [x[j]] });
      j++;
    }
    if (decided === null) {
      decided = x.length <= y.length;
      yield b.step(
        decided ? 'visit' : 'error',
        decided
          ? `„${x}“ е начало на „${y}“ (или са равни) — по-късата е по-малка, двойката е наредена.`
          : `Общите ${j} букви съвпадат, но „${x}“ е по-дълга от „${y}“. Празното място е по-малко от всяка буква, значи „${x}“ > „${y}“.`,
        { at: i + 1, matched: decided ? pair : [], bad: decided ? [] : pair },
      );
    }
    if (!decided) {
      yield b.step('error', `Двойка ${i}, ${i + 1} е обърната — връщаме false, без да гледаме останалите.`, { bad: pair, result: 'false' });
      return;
    }
  }
  yield b.step('ok', words.length > 1 ? 'Всяка двойка съседи е наредена, значи и цялата редица — true.' : 'По-малко от две думи са винаги наредени — true.', {
    matched: words.map((_, i) => i),
    result: 'true',
  });
}

/* ---------- task 5: equal elements close to each other ---------- */

export function containsNearbyDuplicate(nums: number[], k: number): boolean {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    if (seen.has(nums[i]) && i - seen.get(nums[i])! <= k) return true;
    seen.set(nums[i], i);
  }
  return false;
}

export function* nearbyTrace(nums: number[], k: number): Generator<TaskStep> {
  const b = new Board(nums.map(String), 'стойност → последен индекс');
  yield b.step(
    'start',
    `Търсим два равни елемента на разстояние най-много ${k}. Помним за всяка стойност само последния ѝ индекс: ако по-старо срещане е на разстояние ≤ k, по-новото е още по-близо, значи по-старото никога не потрябва.`,
  );
  for (let i = 0; i < nums.length; i++) {
    const key = String(nums[i]);
    if (b.map.has(key)) {
      const j = Number(b.map.get(key));
      if (i - j <= k) {
        yield b.step('ok', `nums[${i}] = ${nums[i]} е видяно на индекс ${j}: ${i} - ${j} = ${i - j} ≤ ${k}. Връщаме true.`, { at: i, matched: [j, i], hot: [key], result: 'true' });
        return;
      }
      b.map.set(key, String(i));
      yield b.step('push', `nums[${i}] = ${nums[i]} е видяно на индекс ${j}, но ${i} - ${j} = ${i - j} > ${k}. Записваме новия индекс ${i} — оттук нататък той е по-близкият.`, {
        at: i,
        bad: [j],
        hot: [key],
      });
      continue;
    }
    b.map.set(key, String(i));
    yield b.step('push', `nums[${i}] = ${nums[i]} не е виждано: seen[${nums[i]}] = ${i}.`, { at: i, hot: [key] });
  }
  yield b.step('error', `Масивът свърши без два равни елемента на разстояние ≤ ${k}. Връщаме false.`, { result: 'false' });
}

/* ---------- task 4: group anagrams ---------- */

const sorted = (word: string): string => [...word].sort().join('');

export function groupAnagrams(words: string[]): string[][] {
  const groupOf = new Map<string, number>();
  const result: string[][] = [];
  for (const word of words) {
    const key = sorted(word);
    const at = groupOf.get(key);
    if (at === undefined) {
      groupOf.set(key, result.length);
      result.push([word]);
    } else result[at].push(word);
  }
  return result;
}

const showGroups = (groups: string[][]): string => `[${groups.map((g) => `[${g.map((w) => `"${w}"`).join(',')}]`).join(',')}]`;

export function* anagramsTrace(words: string[]): Generator<TaskStep> {
  const b = new Board(words.map((w) => w || '""'), 'сортирана дума → група');
  const members = new Map<string, number[]>();
  const result: string[][] = [];
  yield b.step(
    'start',
    'Анаграмите имат едни и същи букви, значи и една и съща сортирана дума. Тя е ключът: всички думи с еднакъв ключ отиват в една група.',
  );
  for (let i = 0; i < words.length; i++) {
    const key = sorted(words[i]);
    const shown = key || '""';
    if (!b.map.has(shown)) {
      yield b.step('visit', `"${words[i]}" сортирана е "${key}". Такъв ключ няма — "${words[i]}" започва нова група.`, { at: i, miss: [shown] });
      members.set(shown, [i]);
      result.push([words[i]]);
      b.map.set(shown, words[i] || '""');
      yield b.step('push', `groupOf["${key}"] = ${result.length - 1}: група ${result.length - 1} е [${words[i] || '""'}].`, {
        at: i,
        hot: [shown],
        matched: [i],
        result: showGroups(result),
      });
      continue;
    }
    const mine = members.get(shown)!;
    mine.push(i);
    result[[...b.map.keys()].indexOf(shown)].push(words[i]);
    b.map.set(shown, mine.map((j) => words[j] || '""').join(', '));
    yield b.step('push', `"${words[i]}" сортирана е "${key}" — ключът вече е в таблицата. Добавяме я към групата на ${mine.slice(0, -1).map((j) => `"${words[j]}"`).join(', ')}.`, {
      at: i,
      hot: [shown],
      matched: [...mine],
      result: showGroups(result),
    });
  }
  yield b.step('ok', `Всяка дума мина веднъж: ${result.length === 1 ? 'една група' : `${result.length} групи`}.`, { result: showGroups(result) });
}

/* ---------- task 6: the longest substring without repeated characters ---------- */

export function lengthOfLongestSubstring(s: string): number {
  const last = new Map<string, number>();
  let left = 0;
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = last.get(s[i]);
    if (seen !== undefined && seen >= left) left = seen + 1;
    last.set(s[i], i);
    best = Math.max(best, i - left + 1);
  }
  return best;
}

const ch = (c: string): string => (c === ' ' ? '␣' : c);

export function* longestTrace(s: string): Generator<TaskStep> {
  const b = new Board([...s].map(ch), 'символ → последен индекс');
  const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k);
  let left = 0;
  let best = 0;
  let bestFrom = 0;
  const shown = () => `${best}${best ? ` ("${s.slice(bestFrom, bestFrom + best)}")` : ''}`;
  yield b.step(
    'start',
    'Прозорецът [left, i] няма повторения. i расте с едно на всяка стъпка; ако s[i] вече е в прозореца, left скача точно след предишното му срещане.',
    { result: '0' },
  );
  for (let i = 0; i < s.length; i++) {
    const key = ch(s[i]);
    const seen = b.map.has(key) ? Number(b.map.get(key)) : undefined;
    if (seen !== undefined && seen >= left) {
      yield b.step('visit', `'${key}' е видян на индекс ${seen}, вътре в прозореца [${left}, ${i - 1}] — повторение. left = ${seen} + 1 = ${seen + 1}.`, {
        at: i,
        bad: [seen],
        matched: range(left, i - 1),
        hot: [key],
      });
      left = seen + 1;
    } else if (seen !== undefined) {
      yield b.step('visit', `'${key}' е видян на индекс ${seen}, но прозорецът започва от ${left} — това срещане вече не е в него, left остава.`, {
        at: i,
        matched: range(left, i - 1),
        hot: [key],
      });
    }
    b.map.set(key, String(i));
    const len = i - left + 1;
    const better = len > best;
    if (better) {
      best = len;
      bestFrom = left;
    }
    yield b.step(
      better ? 'ok' : 'push',
      `last['${key}'] = ${i}. Прозорецът е [${left}, ${i}] — "${s.slice(left, i + 1)}", дължина ${len}${better ? ' — нов рекорд' : `; рекордът остава ${best}`}.`,
      { at: i, matched: range(left, i), hot: [key], result: shown() },
    );
  }
  yield b.step('ok', `Низът свърши. Най-дългият подниз без повторения има дължина ${shown()}.`, { result: String(best) });
}

/* ---------- task 7: the most points on one line, with a pair as the key ---------- */

export type Point = [number, number];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** The direction from one point to another as a reduced fraction with a fixed sign, as in 7.cpp. */
export function direction(dx: number, dy: number): Point {
  const g = gcd(Math.abs(dx), Math.abs(dy));
  dx /= g;
  dy /= g;
  if (dx < 0 || (dx === 0 && dy < 0)) return [-dx || 0, -dy || 0];
  return [dx, dy];
}

export function maxPoints(points: Point[]): number {
  const n = points.length;
  let best = Math.min(n, 1);
  for (let i = 0; i < n; i++) {
    const count = new Map<string, number>();
    for (let j = i + 1; j < n; j++) {
      const key = direction(points[j][0] - points[i][0], points[j][1] - points[i][1]).join(',');
      const c = (count.get(key) ?? 0) + 1;
      count.set(key, c);
      best = Math.max(best, c + 1);
    }
  }
  return best;
}

export function* pointsTrace(points: Point[]): Generator<TaskStep> {
  const b = new Board(
    points.map(([x, y]) => `(${x},${y})`),
    'посока (dx, dy) → брой точки',
  );
  const n = points.length;
  let best = Math.min(n, 1);
  let bestLine: number[] = n ? [0] : [];
  yield b.step(
    'start',
    'За всяка точка p броим останалите по посоката им от p. Посоката е двойка (dx, dy), съкратена с НОД и с фиксиран знак — ключ от тип std::pair<int, int>, затова таблицата иска собствена хеш функция.',
    { result: String(best) },
  );
  for (let i = 0; i < n; i++) {
    if (i + 1 >= n) break;
    b.map.clear();
    const along = new Map<string, number[]>();
    yield b.step('call', `p = ${b.tape[i]}. Таблицата започва празна; гледаме само точките след p — правите през по-ранните вече са преброени.`, {
      at: i,
      result: String(best),
    });
    for (let j = i + 1; j < n; j++) {
      const dx = points[j][0] - points[i][0];
      const dy = points[j][1] - points[i][1];
      const d = direction(dx, dy);
      const key = `(${d[0]},${d[1]})`;
      const line = [...(along.get(key) ?? []), j];
      along.set(key, line);
      const c = line.length;
      b.map.set(key, String(c));
      const better = c + 1 > best;
      if (better) {
        best = c + 1;
        bestLine = [i, ...line];
      }
      const g = gcd(Math.abs(dx), Math.abs(dy));
      const reduced = g === 1 ? '' : `, ÷ ${g}`;
      const flip = d[0] !== dx / g || d[1] !== dy / g ? ', обръщаме знака' : '';
      yield b.step(
        better ? 'ok' : 'visit',
        `${b.tape[j]} − ${b.tape[i]} = (${dx},${dy})${reduced}${flip} → ${key}. count[${key}] = ${c}: ${c + 1} точки на тази права${better ? ' — нов рекорд' : ''}.`,
        { at: i, matched: [i, ...line], hot: [key], result: String(best) },
      );
    }
  }
  yield b.step('ok', `Най-много ${best} ${best === 1 ? 'точка' : 'точки'} на една права.`, { matched: bestLine, result: String(best) });
}

/** Points written as `x y` pairs, separated by anything else. */
export function parsePoints(text: string, limit = 10): Point[] {
  const nums = (text.match(/-?\d+/g) ?? []).map(Number);
  const out: Point[] = [];
  const seen = new Set<string>();
  for (let k = 0; k + 1 < nums.length && out.length < limit; k += 2) {
    const key = `${nums[k]},${nums[k + 1]}`;
    if (seen.has(key)) continue; // the task promises different points
    seen.add(key);
    out.push([nums[k], nums[k + 1]]);
  }
  return out;
}

/* ---------- reading the fields ---------- */

export const parseInts = (text: string, limit = 16): number[] => (text.match(/-?\d+/g) ?? []).slice(0, limit).map(Number);

export const parseWords = (text: string, limit = 12): string[] => (text.toLowerCase().match(/[a-z]+/g) ?? []).slice(0, limit);
