import type { BstStep } from './bst';
import type { AuxPanel, Mark, TNode, Tree } from './tree';

export type RbColor = 'red' | 'black';

export interface RbNode {
  id: number;
  val: string;
  kids: [number | null, number | null];
  red: boolean;
}

export interface RbModel {
  nodes: Map<number, RbNode>;
  root: number | null;
  next: number;
}

interface Spot {
  parent: number | null;
  slot: 0 | 1;
}

export const emptyRb = (): RbModel => ({ nodes: new Map(), root: null, next: 1 });

const node = (m: RbModel, id: number): RbNode => m.nodes.get(id)!;
const val = (m: RbModel, id: number): string => node(m, id).val;
const keyOf = (m: RbModel, id: number): number => Number(node(m, id).val);
const left = (m: RbModel, id: number): number | null => node(m, id).kids[0];
const right = (m: RbModel, id: number): number | null => node(m, id).kids[1];
const isRed = (m: RbModel, id: number | null): boolean => id !== null && node(m, id).red;

const make = (m: RbModel, value: number): number => {
  const id = m.next++;
  m.nodes.set(id, { id, val: String(value), kids: [null, null], red: true });
  return id;
};

const link = (m: RbModel, spot: Spot, child: number | null): void => {
  if (spot.parent === null) m.root = child;
  else node(m, spot.parent).kids[spot.slot] = child;
};

export const snapshot = (m: RbModel): TNode[] => [...m.nodes.values()].map((n) => ({ id: n.id, val: n.val, kids: [...n.kids] }));

export const treeOfRb = (m: RbModel): Tree => ({ nodes: new Map(snapshot(m).map((n) => [n.id, n])), root: m.root, binary: true });

export const colorsOf = (m: RbModel): Record<number, RbColor> =>
  Object.fromEntries([...m.nodes.values()].map((n) => [n.id, n.red ? 'red' : 'black']));

function rotateLeft(m: RbModel, h: number, spot: Spot): number {
  const x = right(m, h)!;
  node(m, h).kids[1] = left(m, x);
  node(m, x).kids[0] = h;
  node(m, x).red = node(m, h).red;
  node(m, h).red = true;
  link(m, spot, x);
  return x;
}

function rotateRight(m: RbModel, h: number, spot: Spot): number {
  const x = left(m, h)!;
  node(m, h).kids[0] = right(m, x);
  node(m, x).kids[1] = h;
  node(m, x).red = node(m, h).red;
  node(m, h).red = true;
  link(m, spot, x);
  return x;
}

function flipColors(m: RbModel, h: number): void {
  const me = node(m, h);
  me.red = !me.red;
  const l = node(m, me.kids[0]!);
  const r = node(m, me.kids[1]!);
  l.red = !l.red;
  r.red = !r.red;
}

const minOf = (m: RbModel, id: number): number => {
  let at = id;
  while (left(m, at) !== null) at = left(m, at)!;
  return at;
};

export function heightOfRb(m: RbModel, id: number | null = m.root): number {
  if (id === null) return -1;
  return 1 + Math.max(heightOfRb(m, left(m, id)), heightOfRb(m, right(m, id)));
}

export function blackHeight(m: RbModel, id: number | null = m.root): number {
  if (id === null) return 0;
  return (isRed(m, id) ? 0 : 1) + blackHeight(m, left(m, id));
}

export function keysInOrder(m: RbModel, id: number | null = m.root): number[] {
  if (id === null) return [];
  return [...keysInOrder(m, left(m, id)), keyOf(m, id), ...keysInOrder(m, right(m, id))];
}

export const contains = (m: RbModel, k: number): boolean => {
  let at = m.root;
  while (at !== null) {
    if (k < keyOf(m, at)) at = left(m, at);
    else if (keyOf(m, at) < k) at = right(m, at);
    else return true;
  }
  return false;
};

/** Level order of the keys, or of the colours as R and B, with the trailing nulls dropped. */
export function levelTokens(m: RbModel, colors = false): string[] {
  if (m.root === null) return [];
  const out: string[] = [];
  const queue: (number | null)[] = [m.root];
  while (queue.length) {
    const id = queue.shift()!;
    if (id === null) {
      out.push('null');
      continue;
    }
    const me = node(m, id);
    out.push(colors ? (me.red ? 'R' : 'B') : me.val);
    queue.push(me.kids[0], me.kids[1]);
  }
  while (out.length && out[out.length - 1] === 'null') out.pop();
  return out;
}

interface Frame {
  message: string;
  kind: BstStep['kind'];
  current: number | null;
  path: number[];
  spot: number[];
  fresh: number | null;
}

function toStep(m: RbModel, f: Frame): BstStep {
  const marks: Record<number, Mark> = {};
  for (const id of f.path) if (m.nodes.has(id)) marks[id] = 'path';
  for (const id of f.spot) if (m.nodes.has(id)) marks[id] = 'queue';
  if (f.fresh !== null && m.nodes.has(f.fresh)) marks[f.fresh] = 'done';
  if (f.current !== null && m.nodes.has(f.current)) marks[f.current] = 'current';
  const aux: AuxPanel[] = [
    { label: 'път до корена', items: f.path.filter((id) => m.nodes.has(id)).map((id) => val(m, id)), shape: 'row' },
  ];
  return {
    kind: f.kind,
    message: f.message,
    marks,
    aux,
    out: [],
    nodes: snapshot(m),
    root: m.root,
    colors: colorsOf(m),
  };
}

function* fixUp(m: RbModel, h: number, spot: Spot, path: number[], fresh: number | null): Generator<BstStep, number> {
  let top = h;
  let touched = false;

  if (isRed(m, right(m, top)) && !isRed(m, left(m, top))) {
    const red = right(m, top)!;
    yield toStep(m, {
      kind: 'pop',
      message: `Връзката от ${val(m, top)} надясно към ${val(m, red)} е червена, а наляво червена няма. Ляво наклоненото дърво не допуска червена връзка вдясно: лява ротация около ${val(m, top)} я обръща наляво.`,
      current: top,
      path,
      spot: [red],
      fresh,
    });
    const was = val(m, top);
    top = rotateLeft(m, top, spot);
    touched = true;
    yield toStep(m, {
      kind: 'move',
      message: `${val(m, top)} заема мястото и цвета на ${was}, а ${was} слиза наляво и става червен. Наредбата е същата, черната височина — също: преместиха се три указателя и два цвята.`,
      current: top,
      path,
      spot: [left(m, top)!],
      fresh,
    });
  }

  if (isRed(m, left(m, top)) && isRed(m, left(m, left(m, top)!))) {
    const l = left(m, top)!;
    const ll = left(m, l)!;
    yield toStep(m, {
      kind: 'pop',
      message: `${val(m, top)} има червена връзка вляво към ${val(m, l)}, а ${val(m, l)} — пак червена вляво към ${val(m, ll)}. Две червени една след друга не се допускат: дясна ротация около ${val(m, top)}.`,
      current: top,
      path,
      spot: [l, ll],
      fresh,
    });
    const was = val(m, top);
    top = rotateRight(m, top, spot);
    touched = true;
    yield toStep(m, {
      kind: 'move',
      message: `${val(m, top)} се вдигна над ${was}. Сега и двете деца на ${val(m, top)} са червени — точно случаят, който третата проверка хваща.`,
      current: top,
      path,
      spot: [left(m, top)!, right(m, top)!],
      fresh,
    });
  }

  if (isRed(m, left(m, top)) && isRed(m, right(m, top))) {
    const l = left(m, top)!;
    const r = right(m, top)!;
    yield toStep(m, {
      kind: 'pop',
      message: `И двете деца на ${val(m, top)} са червени — това е 4-възел от 2-3 дървото, сглобен от ${val(m, l)}, ${val(m, top)} и ${val(m, r)}. Разцепваме го с преоцветяване, без да местим указатели.`,
      current: top,
      path,
      spot: [l, r],
      fresh,
    });
    flipColors(m, top);
    touched = true;
    yield toStep(m, {
      kind: 'move',
      message: `${val(m, l)} и ${val(m, r)} станаха черни, а ${val(m, top)} — червен. Всеки път през ${val(m, top)} си запазва черната височина, но червената връзка се изкачи едно ниво: сега бащата ѝ се занимава.`,
      current: top,
      path,
      spot: [l, r],
      fresh,
    });
  }

  if (!touched) {
    yield toStep(m, {
      kind: 'keep',
      message: `При ${val(m, top)} и трите проверки минават: няма червено вдясно, няма две червени вляво една след друга, няма две червени деца. Връщаме се нагоре, без да пипаме нищо.`,
      current: top,
      path,
      spot: [],
      fresh,
    });
  }

  return top;
}

function* put(m: RbModel, h: number | null, spot: Spot, k: number, path: number[]): Generator<BstStep, number> {
  if (h === null) {
    const fresh = make(m, k);
    link(m, spot, fresh);
    yield toStep(m, {
      kind: 'push',
      message: `Празно поддърво — тук е мястото на ${k}. Новият възел влиза червен: червената връзка не се брои в черната височина, затова свойството „еднакъв брой черни по всеки път“ остава изпълнено и остава да се поправи само евентуално червено до червено.`,
      current: fresh,
      path,
      spot: [],
      fresh,
    });
    return fresh;
  }

  if (k < keyOf(m, h)) {
    yield toStep(m, {
      kind: 'move',
      message: `${k} < ${val(m, h)} — спускаме се вляво.`,
      current: h,
      path,
      spot: [],
      fresh: null,
    });
    yield* put(m, left(m, h), { parent: h, slot: 0 }, k, [...path, h]);
  } else if (keyOf(m, h) < k) {
    yield toStep(m, {
      kind: 'move',
      message: `${val(m, h)} < ${k} — спускаме се вдясно.`,
      current: h,
      path,
      spot: [],
      fresh: null,
    });
    yield* put(m, right(m, h), { parent: h, slot: 1 }, k, [...path, h]);
  } else {
    yield toStep(m, {
      kind: 'keep',
      message: `${k} вече е в дървото: презаписваме стойността и спираме. Нито един указател и нито един цвят не се променя.`,
      current: h,
      path,
      spot: [],
      fresh: null,
    });
    return h;
  }

  return yield* fixUp(m, h, spot, path, null);
}

export function* insertTrace(m: RbModel, k: number): Generator<BstStep> {
  const before = m.nodes.size;
  const top = yield* put(m, m.root, { parent: null, slot: 0 }, k, []);
  m.root = top;

  if (node(m, top).red) {
    node(m, top).red = false;
    yield toStep(m, {
      kind: 'visit',
      message: `Коренът ${val(m, top)} се оказа червен — put винаги завършва с root->color = BLACK. Това е единственият момент, в който черната височина на цялото дърво се увеличава с 1, и тя се увеличава наведнъж по всички пътища.`,
      current: top,
      path: [],
      spot: [],
      fresh: null,
    });
  }

  yield toStep(m, {
    kind: 'ok',
    message:
      m.nodes.size === before
        ? `Готово: ${k} вече беше в дървото, така че структурата и цветовете са непокътнати. Височина ${heightOfRb(m)} при ${m.nodes.size} възела.`
        : `Готово: ${m.nodes.size} възела, височина ${heightOfRb(m)}, черна височина ${blackHeight(m)}. Вмъкването мина по един път надолу и по същия път нагоре — O(log n), и най-много по три проверки на ниво.`,
    current: null,
    path: [],
    spot: [],
    fresh: null,
  });
}

function* moveRedLeft(m: RbModel, h: number, spot: Spot, path: number[]): Generator<BstStep, number> {
  let top = h;
  const l = left(m, top)!;
  const r = right(m, top)!;
  yield toStep(m, {
    kind: 'pop',
    message: `${val(m, l)} и лявото му дете са черни, а ние трябва да слезем наляво. В поддърво без червена връзка не може да се трие, затова първо заемаме червено: преоцветяваме ${val(m, top)}, ${val(m, l)} и ${val(m, r)}.`,
    current: top,
    path,
    spot: [l, r],
    fresh: null,
  });
  flipColors(m, top);
  yield toStep(m, {
    kind: 'move',
    message: `${val(m, l)} стана червен — вече има какво да се вземе отляво. Ако и братът ${val(m, r)} има червено отляво, трябва да му върнем заема.`,
    current: top,
    path,
    spot: [l, r],
    fresh: null,
  });

  if (isRed(m, left(m, right(m, top)!))) {
    const brother = right(m, top)!;
    yield toStep(m, {
      kind: 'pop',
      message: `Братът ${val(m, brother)} има червено ляво дете ${val(m, left(m, brother)!)} — може да дава. Вземаме оттам с две ротации и обратно преоцветяване, иначе ${val(m, brother)} остава с по-малка черна височина.`,
      current: top,
      path,
      spot: [brother, left(m, brother)!],
      fresh: null,
    });
    rotateRight(m, brother, { parent: top, slot: 1 });
    top = rotateLeft(m, top, spot);
    flipColors(m, top);
    yield toStep(m, {
      kind: 'move',
      message: `${val(m, top)} се изкачи от дясното поддърво и сега е корен на поддървото: заемът е върнат, а червеното остана отляво, където слизаме.`,
      current: top,
      path,
      spot: [left(m, top)!, right(m, top)!],
      fresh: null,
    });
  }

  return top;
}

function* moveRedRight(m: RbModel, h: number, spot: Spot, path: number[]): Generator<BstStep, number> {
  let top = h;
  const l = left(m, top)!;
  const r = right(m, top)!;
  yield toStep(m, {
    kind: 'pop',
    message: `${val(m, r)} и лявото му дете са черни, а ние трябва да слезем надясно. Пак заемаме червено: преоцветяваме ${val(m, top)}, ${val(m, l)} и ${val(m, r)}.`,
    current: top,
    path,
    spot: [l, r],
    fresh: null,
  });
  flipColors(m, top);
  yield toStep(m, {
    kind: 'move',
    message: `${val(m, r)} стана червен. Остава да проверим дали ${val(m, l)} не е длъжник — ако има червено ляво дете, връщаме заема с една ротация.`,
    current: top,
    path,
    spot: [l, r],
    fresh: null,
  });

  if (isRed(m, left(m, left(m, top)!))) {
    const was = val(m, top);
    top = rotateRight(m, top, spot);
    flipColors(m, top);
    yield toStep(m, {
      kind: 'move',
      message: `${val(m, top)} се вдигна над ${was} и заемът е върнат. Червеното е от страната, в която слизаме.`,
      current: top,
      path,
      spot: [left(m, top)!, right(m, top)!],
      fresh: null,
    });
  }

  return top;
}

function* removeMin(m: RbModel, h: number, spot: Spot, path: number[]): Generator<BstStep, number | null> {
  let top = h;

  if (left(m, top) === null) {
    const gone = val(m, top);
    m.nodes.delete(top);
    link(m, spot, null);
    yield toStep(m, {
      kind: 'ok',
      message: `${gone} е най-левият възел и няма ляво дете — махаме го. Стигнахме дотук с червена връзка, затова изчезването му не скъсява нито един път по черни възли.`,
      current: null,
      path,
      spot: [],
      fresh: null,
    });
    return null;
  }

  if (!isRed(m, left(m, top)) && !isRed(m, left(m, left(m, top)!))) {
    top = yield* moveRedLeft(m, top, spot, path);
  }

  const sub = yield* removeMin(m, left(m, top)!, { parent: top, slot: 0 }, [...path, top]);
  node(m, top).kids[0] = sub;

  return yield* fixUp(m, top, spot, path, null);
}

function* removeAt(m: RbModel, h: number, spot: Spot, k: number, path: number[]): Generator<BstStep, number | null> {
  let top = h;

  if (k < keyOf(m, top)) {
    yield toStep(m, {
      kind: 'move',
      message: `${k} < ${val(m, top)} — търсеният ключ е вляво.`,
      current: top,
      path,
      spot: [],
      fresh: null,
    });

    if (!isRed(m, left(m, top)) && !isRed(m, left(m, left(m, top)!))) {
      top = yield* moveRedLeft(m, top, spot, path);
    }

    const sub = yield* removeAt(m, left(m, top)!, { parent: top, slot: 0 }, k, [...path, top]);
    node(m, top).kids[0] = sub;
  } else {
    if (isRed(m, left(m, top))) {
      const l = left(m, top)!;
      yield toStep(m, {
        kind: 'pop',
        message: `Връзката от ${val(m, top)} към ${val(m, l)} е червена, а ние ще работим вдясно. Дясна ротация около ${val(m, top)} премества червеното надясно, където ни трябва.`,
        current: top,
        path,
        spot: [l],
        fresh: null,
      });
      const was = val(m, top);
      top = rotateRight(m, top, spot);
      yield toStep(m, {
        kind: 'move',
        message: `${val(m, top)} е новият корен на поддървото, а ${was} слезе надясно с червена връзка.`,
        current: top,
        path,
        spot: [right(m, top)!],
        fresh: null,
      });
    }

    if (keyOf(m, top) === k && right(m, top) === null) {
      const gone = val(m, top);
      m.nodes.delete(top);
      link(m, spot, null);
      yield toStep(m, {
        kind: 'ok',
        message: `${gone} е търсеният ключ и няма дясно дете, значи няма и ляво — това е лист с червена връзка към бащата. Махаме го и черната височина никъде не се променя.`,
        current: null,
        path,
        spot: [],
        fresh: null,
      });
      return null;
    }

    if (!isRed(m, right(m, top)) && !isRed(m, left(m, right(m, top)!))) {
      top = yield* moveRedRight(m, top, spot, path);
    }

    if (keyOf(m, top) === k) {
      const heir = minOf(m, right(m, top)!);
      yield toStep(m, {
        kind: 'pop',
        message: `${val(m, top)} е търсеният ключ и има две деца. Най-малкият ключ в дясното поддърво е ${val(m, heir)}: презаписваме ключа на ${val(m, top)} с него и остава да махнем самия ${val(m, heir)}. Тук ключът се копира, а възелът остава — затова указател към ${val(m, top)} след това сочи възел с друг ключ.`,
        current: top,
        path,
        spot: [heir],
        fresh: null,
      });
      node(m, top).val = val(m, heir);
      const sub = yield* removeMin(m, right(m, top)!, { parent: top, slot: 1 }, [...path, top]);
      node(m, top).kids[1] = sub;
    } else {
      yield toStep(m, {
        kind: 'move',
        message: `${val(m, top)} < ${k} — търсеният ключ е вдясно.`,
        current: top,
        path,
        spot: [],
        fresh: null,
      });
      const sub = yield* removeAt(m, right(m, top)!, { parent: top, slot: 1 }, k, [...path, top]);
      node(m, top).kids[1] = sub;
    }
  }

  return yield* fixUp(m, top, spot, path, null);
}

export function* deleteTrace(m: RbModel, k: number): Generator<BstStep> {
  if (!contains(m, k)) {
    yield toStep(m, {
      kind: 'error',
      message: m.root === null ? 'Дървото е празно — нищо за триене.' : `${k} го няма в дървото, затова remove излиза веднага и не пипа нито цвят, нито указател.`,
      current: null,
      path: [],
      spot: [],
      fresh: null,
    });
    return;
  }

  const root = m.root!;
  if (!isRed(m, left(m, root)) && !isRed(m, right(m, root))) {
    node(m, root).red = true;
    yield toStep(m, {
      kind: 'push',
      message: `Триенето върви надолу само през червени връзки. Коренът ${val(m, root)} няма червено дете, затова самият той се оцветява в червено назаем — в края ще го върнем в черно.`,
      current: root,
      path: [],
      spot: [],
      fresh: null,
    });
  }

  const top = yield* removeAt(m, root, { parent: null, slot: 0 }, k, []);
  m.root = top;

  if (top !== null && node(m, top).red) {
    node(m, top).red = false;
    yield toStep(m, {
      kind: 'visit',
      message: `Коренът ${val(m, top)} се връща в черно — заемът е изплатен.`,
      current: top,
      path: [],
      spot: [],
      fresh: null,
    });
  }

  yield toStep(m, {
    kind: 'ok',
    message:
      m.root === null
        ? 'Дървото е празно.'
        : `Готово: ${k} го няма, остават ${m.nodes.size} възела с височина ${heightOfRb(m)} и черна височина ${blackHeight(m)}. Триенето слезе до дъното и се върна по същия път, като на всяко ниво прави най-много две ротации и две преоцветявания — пак O(log n).`,
    current: null,
    path: [],
    spot: [],
    fresh: null,
  });
}

export const drain = (gen: Generator<BstStep>): BstStep[] => [...gen];

/** The tree repeated left-leaning red-black insertion builds, the way RedBlackTree.h builds it. */
export function rbFrom(keys: number[]): RbModel {
  const m = emptyRb();
  for (const value of keys) drain(insertTrace(m, value));
  return m;
}

export const parseKeys = (text: string, limit = 20): number[] =>
  text
    .replace(/[[\]]/g, ' ')
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)
    .filter((v) => Number.isInteger(v))
    .slice(0, limit);
