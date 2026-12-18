/* The two hash tables of week 11, SeparateChainingHashST.cpp and LinearProbingHashST.cpp, with
   integer keys. std::hash<int> is the identity in both libc++ and libstdc++, so with integer keys
   the bucket of every key here is the bucket the C++ code picks, and src/lib/week11.test.ts checks
   every table state against cpp.json. Only the keys are modelled: the values never move a key. */

export type HashMode = 'chain' | 'probe';
/** `course` is the `hash` of the C++ code: std::hash<int>, the bit mixing, `& (m - 1)`. `mask` is
    the same without the mixing, to show what the mixing is for. */
export type HashFn = 'course' | 'mask';

export interface HashModel {
  mode: HashMode;
  /** Number of buckets (chaining) or slots (linear probing). A power of 2, as `hash` needs. */
  m: number;
  /** Number of keys. */
  n: number;
  /** One list per bucket; with linear probing every list has at most one key: empty or taken. */
  table: number[][];
  /** Chaining only: the largest average chain length before the table doubles. The C++ code uses
      10 (`n >= 10 * m`) and halves at a fifth of it (`n <= 2 * m`); the widget lets it be chosen. */
  alpha: number;
  fn: HashFn;
}

export type HashKind = 'start' | 'hash' | 'call' | 'visit' | 'push' | 'move' | 'ok' | 'error';

export interface HashStep {
  kind: HashKind;
  message: string;
  mode: HashMode;
  m: number;
  n: number;
  alpha: number;
  table: string[][];
  /** The bucket or slot being looked at. */
  at: number | null;
  /** With chaining: the position in the bucket's list being compared. */
  item: number | null;
  /** Slots already probed (linear probing) on the way to `at`. */
  probed: number[];
  /** Keys just placed or moved. */
  fresh: string[];
  /** A slot that has just been emptied. */
  gone: number | null;
  /** The key being looked for, put or removed, and how its index was computed. */
  key: string | null;
  hash: HashCalc | null;
}

/** How a key became an index, one box per stage: e.g. 16 → смесване → 17 → & 3 → 1. */
export interface HashCalc {
  key: string;
  parts: [string, string][];
  index: number;
}

export const INIT_CAPACITY = 4;
/** The resize threshold of SeparateChainingHashST.cpp. */
export const CHAIN_ALPHA = 10;

/** With chaining: double when n ≥ grow, halve when n ≤ shrink (10·m and 2·m in the C++ code). */
export const growAt = (md: HashModel): number => md.alpha * md.m;
export const shrinkAt = (md: HashModel): number => (md.alpha / 5) * md.m;
const times = (a: number): string => (a === 1 ? 'm' : `${Number.isInteger(a) ? a : a.toFixed(1)}·m`);

/** The bit mixing of the course's `hash`, applied to std::hash<int>(key), which is the key itself. */
export function mix(key: number): number {
  let h = key | 0;
  h ^= (h >> 20) ^ (h >> 12) ^ (h >> 7) ^ (h >> 4);
  return h;
}

export const hashOf = (key: number, m: number): number => mix(key) & (m - 1);

/** The index of a key in this table, with its hash function. */
export const indexIn = (md: HashModel, key: number): number => (md.fn === 'mask' ? key & (md.m - 1) : hashOf(key, md.m));

export function hashCalc(md: HashModel, key: number): HashCalc {
  const index = indexIn(md, key);
  const parts: [string, string][] = [['std::hash<int>', String(key)]];
  if (md.fn === 'course') parts.push(['смесване', String(mix(key))]);
  parts.push([`& ${md.m - 1}`, String(index)]);
  return { key: String(key), parts, index };
}

/** How `hash(key)` is computed, for the messages: the mixing is shown only when it changes something. */
export function hashText(key: number, m: number, fn: HashFn = 'course'): string {
  if (fn === 'mask') return `${key} & ${m - 1} = ${key & (m - 1)} (без смесване)`;
  const mixed = mix(key);
  const i = mixed & (m - 1);
  if (mixed === key) return `hash(${key}) = ${key} & ${m - 1} = ${i}`;
  return `hash(${key}): ${key} ^ (${key} >> 20 ^ ${key} >> 12 ^ ${key} >> 7 ^ ${key} >> 4) = ${mixed}, ${mixed} & ${m - 1} = ${i}`;
}

export const emptyHash = (mode: HashMode, m = INIT_CAPACITY, alpha = CHAIN_ALPHA, fn: HashFn = 'course'): HashModel => ({
  mode,
  m,
  n: 0,
  table: Array.from({ length: m }, () => []),
  alpha,
  fn,
});

/* ---------- the operations without a trace, exactly as the C++ code does them ---------- */

function resize(md: HashModel, capacity: number): void {
  const temp = emptyHash(md.mode, capacity, md.alpha, md.fn);
  for (const bucket of md.table) for (const key of bucket) put(temp, key);
  md.m = temp.m;
  md.table = temp.table;
  // SeparateChainingHashST::resize copies n from temp; LinearProbingHashST::resize keeps its own.
  // Both are the same number, because every key is put into temp exactly once.
  md.n = temp.n;
}

export function put(md: HashModel, key: number): void {
  if (md.mode === 'chain') {
    if (md.n >= growAt(md)) resize(md, 2 * md.m);
    const bucket = md.table[indexIn(md, key)];
    if (!bucket.includes(key)) {
      md.n++;
      bucket.push(key);
    }
    return;
  }
  if (md.n >= Math.floor(md.m / 2)) resize(md, 2 * md.m);
  let i = indexIn(md, key);
  for (; md.table[i].length; i = (i + 1) % md.m) if (md.table[i][0] === key) return;
  md.table[i] = [key];
  md.n++;
}

export function contains(md: HashModel, key: number): boolean {
  if (md.mode === 'chain') return md.table[indexIn(md, key)].includes(key);
  for (let i = indexIn(md, key); md.table[i].length; i = (i + 1) % md.m) if (md.table[i][0] === key) return true;
  return false;
}

export function remove(md: HashModel, key: number): void {
  if (md.mode === 'chain') {
    const bucket = md.table[indexIn(md, key)];
    const at = bucket.indexOf(key);
    if (at >= 0) {
      md.n--;
      bucket.splice(at, 1);
    }
    if (md.m > INIT_CAPACITY && md.n <= shrinkAt(md)) resize(md, Math.floor(md.m / 2));
    return;
  }
  if (!contains(md, key)) return;
  let i = indexIn(md, key);
  while (md.table[i][0] !== key) i = (i + 1) % md.m;
  md.table[i] = [];
  i = (i + 1) % md.m;
  while (md.table[i].length) {
    const again = md.table[i][0];
    md.table[i] = [];
    md.n--;
    put(md, again);
    i = (i + 1) % md.m;
  }
  md.n--;
  if (md.n > 0 && md.n <= Math.floor(md.m / 8)) resize(md, Math.floor(md.m / 2));
}

export function hashFrom(mode: HashMode, keys: number[], alpha = CHAIN_ALPHA, fn: HashFn = 'course'): HashModel {
  const md = emptyHash(mode, INIT_CAPACITY, alpha, fn);
  for (const key of keys) put(md, key);
  return md;
}

/** Keys in the order `keys()` returns them: bucket by bucket, each list from the front. */
export const keysOf = (md: HashModel): number[] => md.table.flat();

/** The table as the fixtures write it: chains as lists, slots as a key or null. */
export const tableOf = (md: HashModel): (number[] | number | null)[] =>
  md.mode === 'chain' ? md.table.map((b) => [...b]) : md.table.map((b) => (b.length ? b[0] : null));

/* ---------- the traces ---------- */

interface Look {
  at?: number | null;
  item?: number | null;
  probed?: number[];
  fresh?: number[];
  gone?: number | null;
  key?: number;
}

function snap(md: HashModel, kind: HashKind, message: string, look: Look = {}): HashStep {
  return {
    kind,
    message,
    mode: md.mode,
    m: md.m,
    n: md.n,
    alpha: md.alpha,
    table: md.table.map((b) => b.map(String)),
    at: look.at ?? null,
    item: look.item ?? null,
    probed: look.probed ?? [],
    fresh: (look.fresh ?? []).map(String),
    gone: look.gone ?? null,
    key: look.key === undefined ? null : String(look.key),
    hash: look.key === undefined ? null : hashCalc(md, look.key),
  };
}

const where = (md: HashModel, i: number): string => (md.mode === 'chain' ? `кофа ${i}` : `слот ${i}`);

function* resizeTrace(md: HashModel, capacity: number, why: string): Generator<HashStep> {
  yield snap(md, 'push', `${why} — resize(${capacity}).`);
  const keys = keysOf(md);
  resize(md, capacity);
  const spots = keys.map((k) => {
    const at = md.table.findIndex((b) => b.includes(k));
    return `${k} → ${at}`;
  });
  yield snap(
    md,
    'move',
    keys.length
      ? `Нова таблица с m = ${md.m}: всеки ключ минава отново през hash, защото маската вече е ${md.m - 1}. ${spots.slice(0, 10).join(', ')}${spots.length > 10 ? ` и още ${spots.length - 10}` : ''}.`
      : `Нова таблица с m = ${md.m}.`,
    { fresh: keys },
  );
}

/** Walks the bucket or the probe sequence of `key`; returns where the key is, or where the walk stopped. */
function* seek(md: HashModel, key: number, verb: string): Generator<HashStep, { at: number; item: number; found: boolean; probed: number[] }> {
  const start = indexIn(md, key);
  yield snap(md, 'hash', `Първо хешът: ${hashText(key, md.m, md.fn)}. Значи ${key} принадлежи на ${where(md, start)}.`, { key });
  if (md.mode === 'chain') {
    const bucket = md.table[start];
    yield snap(
      md,
      'call',
      `${verb[0].toUpperCase()}${verb.slice(1)} в ${where(md, start)}, ${bucket.length ? `в която има ${bucket.length === 1 ? 'един ключ' : `${bucket.length} ключа`}` : 'която е празна'}.`,
      { key, at: start },
    );
    for (let j = 0; j < bucket.length; j++) {
      if (bucket[j] === key) return { at: start, item: j, found: true, probed: [] };
      yield snap(md, 'visit', `${bucket[j]} ≠ ${key} — продължаваме по списъка.`, { key, at: start, item: j });
    }
    return { at: start, item: bucket.length, found: false, probed: [] };
  }
  yield snap(md, 'call', `${verb[0].toUpperCase()}${verb.slice(1)} от ${where(md, start)}: ако е там, ще е преди първата празна клетка.`, { key, at: start });
  const probed: number[] = [];
  let i = start;
  while (md.table[i].length) {
    if (md.table[i][0] === key) return { at: i, item: 0, found: true, probed };
    const next = (i + 1) % md.m;
    yield snap(md, 'visit', `Слот ${i} е зает от ${md.table[i][0]} ≠ ${key} — колизия, пробваме следващия: (${i} + 1) % ${md.m} = ${next}.`, {
      key,
      at: i,
      probed,
    });
    probed.push(i);
    i = next;
  }
  return { at: i, item: 0, found: false, probed };
}

export function* putTrace(md: HashModel, key: number): Generator<HashStep> {
  if (md.mode === 'chain') {
    if (md.n >= growAt(md)) {
      yield* resizeTrace(md, 2 * md.m, `n = ${md.n} ≥ ${times(md.alpha)} = ${growAt(md)}: средната дължина на кофа стигна α = ${md.alpha}`);
    }
  } else if (md.n >= Math.floor(md.m / 2)) {
    yield* resizeTrace(md, 2 * md.m, `n = ${md.n} ≥ m / 2 = ${Math.floor(md.m / 2)}: таблицата е наполовина пълна`);
  }
  const { at, item, found, probed } = yield* seek(md, key, 'търсим');
  if (found) {
    yield snap(md, 'ok', `${key} вече е в ${where(md, at)} — само презаписваме стойността. n не се променя.`, { key, at, item, probed });
    return;
  }
  if (md.mode === 'chain') {
    const collided = md.table[at].length > 0;
    md.table[at].push(key);
    md.n++;
    yield snap(
      md,
      'ok',
      collided
        ? `Стигнахме края на списъка: ${key} го няма, добавяме го отзад. Колизия, но безобидна — кофата просто става по-дълга. n = ${md.n}.`
        : `Кофата е празна: ${key} става първият ѝ елемент. n = ${md.n}.`,
      { key, at, item: md.table[at].length - 1, fresh: [key] },
    );
    return;
  }
  md.table[at] = [key];
  md.n++;
  yield snap(
    md,
    'ok',
    probed.length
      ? `Слот ${at} е празен: ${key} ляга тук, ${probed.length === 1 ? 'една позиция' : `${probed.length} позиции`} след своя хеш. n = ${md.n}, запълване ${md.n}/${md.m}.`
      : `Слот ${at} е празен: ${key} ляга точно на хеша си. n = ${md.n}, запълване ${md.n}/${md.m}.`,
    { key, at, probed, fresh: [key] },
  );
}

export function* getTrace(md: HashModel, key: number): Generator<HashStep> {
  const { at, item, found, probed } = yield* seek(md, key, 'търсим');
  if (found) {
    yield snap(md, 'ok', `Намерихме ${key} в ${where(md, at)}${md.mode === 'probe' && probed.length ? ` след ${probed.length + 1} проби` : ''}.`, { key, at, item, probed });
    return;
  }
  yield snap(
    md,
    'error',
    md.mode === 'chain'
      ? `Краят на списъка: ${key} го няма в таблицата (get хвърля изключение). Другите кофи не ни интересуват — ако го имаше, щеше да е тук.`
      : `Слот ${at} е празен: ${key} го няма в таблицата (get хвърля изключение). Ако го имаше, щеше да е преди първата празна клетка.`,
    { key, at, probed },
  );
}

export function* removeTrace(md: HashModel, key: number): Generator<HashStep> {
  const { at, item, found, probed } = yield* seek(md, key, 'търсим');
  if (md.mode === 'chain') {
    if (found) {
      md.table[at].splice(item, 1);
      md.n--;
      yield snap(md, 'ok', `Махаме ${key} от списъка на кофа ${at} — при външното хеширане това е цялото триене. n = ${md.n}.`, { key, at });
    } else {
      yield snap(md, 'error', `${key} го няма в кофа ${at} — нищо не се трие.`, { key, at });
    }
    if (md.m > INIT_CAPACITY && md.n <= shrinkAt(md)) {
      const low = md.alpha / 5;
      yield* resizeTrace(
        md,
        Math.floor(md.m / 2),
        `m = ${md.m} > ${INIT_CAPACITY} и n = ${md.n} ≤ ${times(low)} = ${+shrinkAt(md).toFixed(1)}: средната дължина на кофа падна до α / 5 = ${+low.toFixed(1)}`,
      );
    }
    return;
  }
  if (!found) {
    yield snap(md, 'error', `Слот ${at} е празен: ${key} го няма в таблицата — remove не прави нищо.`, { key, at, probed });
    return;
  }
  md.table[at] = [];
  let i = (at + 1) % md.m;
  yield snap(
    md,
    'push',
    md.table[i].length
      ? `Изпразваме слот ${at}. Но така клъстерът се къса: ключ след него, тръгнал от хеш преди ${at}, вече не би се намерил — търсенето спира на първата празна клетка. Затова всеки ключ до края на клъстера се вмъква наново.`
      : `Изпразваме слот ${at}. Следващият слот ${i} е празен, значи след ${key} няма клъстер за поправяне.`,
    { key, at, gone: at },
  );
  while (md.table[i].length) {
    const again = md.table[i][0];
    md.table[i] = [];
    md.n--;
    put(md, again);
    const now = md.table.findIndex((b) => b.length > 0 && b[0] === again);
    yield snap(
      md,
      'move',
      now === i
        ? `${again} от слот ${i}: вадим го и го слагаме наново — ${hashText(again, md.m, md.fn)}, и пак ляга на слот ${i}.`
        : `${again} от слот ${i}: вадим го и го слагаме наново — ${hashText(again, md.m, md.fn)}, ляга на слот ${now}.`,
      { key: again, at: now, fresh: [again], gone: now === i ? null : i },
    );
    i = (i + 1) % md.m;
  }
  md.n--;
  yield snap(md, 'ok', `Слот ${i} е празен — клъстерът свърши. n = ${md.n}.`, { at: i });
  if (md.n > 0 && md.n <= Math.floor(md.m / 8)) {
    yield* resizeTrace(md, Math.floor(md.m / 2), `n = ${md.n} ≤ m / 8 = ${Math.floor(md.m / 8)}: таблицата е пълна под 12.5%`);
  }
}

export function startStep(md: HashModel, count: number): HashStep {
  const what =
    md.mode === 'chain'
      ? `Външно хеширане: ${md.m} кофи, всяка е std::list. Удвоява се при n ≥ ${times(md.alpha)}, намалява наполовина при n ≤ ${times(md.alpha / 5)}${md.alpha === CHAIN_ALPHA ? ' (както в кода)' : ` (в кода α е ${CHAIN_ALPHA})`}.`
      : `Линейно пробване: ${md.m} слота, всеки е празен или с един ключ. Удвоява се при n ≥ m / 2, намалява при n ≤ m / 8.`;
  return snap(md, 'start', `Таблицата е построена с ${count} вмъквания: n = ${md.n}, m = ${md.m}. ${what}`);
}

/** Integers separated by anything else; `a..b` is a range and `a..b:s` one with a step, for the
    presets that need forty keys or every sixteenth one. */
export function parseKeys(text: string, limit = 64): number[] {
  const out: number[] = [];
  for (const [, a, b, s] of text.matchAll(/(-?\d+)(?:\s*\.\.\s*(-?\d+)(?:\s*:\s*(\d+))?)?/g)) {
    const from = Number(a);
    const to = b === undefined ? from : Number(b);
    const by = Math.max(1, Number(s ?? 1)) * (from <= to ? 1 : -1);
    for (let k = from; from <= to ? k <= to : k >= to; k += by) {
      if (out.length >= limit) return out;
      out.push(k);
    }
  }
  return out;
}

/* ---------- why a remove breaks a cluster: three ways to delete, on a table done on paper ---------- */

export type DeleteWay = 'naive' | 'tomb' | 'course';

/** The tombstone a `deleted` flag leaves in a slot. */
export const TOMB = '†';

/** h(k) = k mod 11, eleven slots, no resizing; 22 1 13 11 24 33 make one cluster over slots 0–5.
    Remove 13 from slot 2 in one of three ways, then look for 11, which sits past it at slot 3. */
export function clusterBreakTrace(way: DeleteWay): HashStep[] {
  const M = 11;
  const table: string[][] = Array.from({ length: M }, () => []);
  for (const k of [22, 1, 13, 11, 24, 33]) {
    let i = k % M;
    while (table[i].length) i = (i + 1) % M;
    table[i] = [String(k)];
  }
  const out: HashStep[] = [];
  const calc = (k: number): HashCalc => ({ key: String(k), parts: [['std::hash<int>', String(k)], ['mod 11', String(k % M)]], index: k % M });
  const n = () => table.filter((s) => s.length && s[0] !== TOMB).length;
  const push = (kind: HashKind, message: string, look: Look = {}): void => {
    out.push({
      kind,
      message,
      mode: 'probe',
      m: M,
      n: n(),
      alpha: 0,
      table: table.map((s) => [...s]),
      at: look.at ?? null,
      item: null,
      probed: look.probed ?? [],
      fresh: (look.fresh ?? []).map(String),
      gone: look.gone ?? null,
      key: look.key === undefined ? null : String(look.key),
      hash: look.key === undefined ? null : calc(look.key),
    });
  };
  const slotOf = (k: number): number => table.findIndex((s) => s[0] === String(k));

  push('start', 'h(k) = k mod 11. Вмъкнати са 22 1 13 11 24 33: 11 и 33 имат хеш 0, а 24 — хеш 2, но местата им са заети и са избутани надясно. Слотове 0–5 са един клъстер.');
  push('hash', 'remove(13): 13 mod 11 = 2.', { key: 13 });
  push('call', '13 е точно на слот 2.', { key: 13, at: 2 });
  table[2] = [];
  if (way === 'naive') {
    push('push', 'Наивно: просто изпразваме слот 2. Клъстерът 0–5 вече е скъсан на две.', { at: 2, gone: 2 });
  } else if (way === 'tomb') {
    table[2] = [TOMB];
    push('push', 'Флаг deleted: слот 2 остава зает за търсенето, но вмъкване може да го преизползва. Нищо не се мести.', { at: 2 });
  } else {
    push('push', 'Кодът на курса: изпразваме слот 2 и вмъкваме наново всеки ключ до края на клъстера.', { at: 2, gone: 2 });
    for (let i = 3; table[i].length; i++) {
      const k = Number(table[i][0]);
      table[i] = [];
      let j = k % M;
      while (table[j].length) j = (j + 1) % M;
      table[j] = [String(k)];
      push('move', `${k} от слот ${i}: хеш ${k % M}, ляга на слот ${j}${j < i ? ' — по-близо до хеша си' : ''}.`, { key: k, at: j, fresh: [k], gone: j === i ? undefined : i });
    }
    push('ok', `Слот ${slotOf(33) + 1} е празен — клъстерът свърши и пак е цял: 0–${slotOf(33)}.`, {});
  }

  push('hash', 'get(11): 11 mod 11 = 0, търсим от слот 0 до първата празна клетка.', { key: 11 });
  const probed: number[] = [];
  for (let i = 0; ; i++) {
    const cell = table[i][0];
    if (cell === '11') {
      push('ok', `Намерихме 11 на слот ${i}${way === 'tomb' ? ' — флагът го спаси' : ''}.`, { key: 11, at: i, probed: [...probed] });
      break;
    }
    if (cell === undefined) {
      push('error', `Слот ${i} е празен — търсенето спира и казва „няма го“. А 11 е на слот ${slotOf(11)}: изгубихме го, без да сме го трили.`, {
        at: i,
        probed: [...probed],
        gone: slotOf(11),
      });
      break;
    }
    push('visit', cell === TOMB ? `Слот ${i} е изтрит, но не празен — продължаваме.` : `Слот ${i} е ${cell} ≠ 11 — продължаваме.`, { key: 11, at: i, probed: [...probed] });
    probed.push(i);
  }
  return out;
}
