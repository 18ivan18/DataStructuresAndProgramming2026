import type { BstStep } from './bst';
import type { AuxPanel, Mark, TNode, Tree } from './tree';

/* Week 9, task 3: balance factors kept up to date on the way back to the root, and the four
   rotations that fix a factor of ±2. A line-by-line port of week09/solutions/3.cpp, so the
   picture and the C++ agree on every snapshot. */

export interface AvlNode {
  id: number;
  val: string;
  kids: [number | null, number | null];
  parent: number | null;
  bf: number;
}

export interface AvlModel {
  nodes: Map<number, AvlNode>;
  root: number | null;
  next: number;
}

export const emptyAvl = (): AvlModel => ({ nodes: new Map(), root: null, next: 1 });

const node = (m: AvlModel, id: number): AvlNode => m.nodes.get(id)!;
const key = (m: AvlModel, id: number): number => Number(node(m, id).val);
const make = (m: AvlModel, value: number): number => {
  const id = m.next++;
  m.nodes.set(id, { id, val: String(value), kids: [null, null], parent: null, bf: 0 });
  return id;
};

export const snapshot = (m: AvlModel): TNode[] => [...m.nodes.values()].map((n) => ({ id: n.id, val: n.val, kids: [...n.kids] }));

export const treeOfAvl = (m: AvlModel): Tree => ({ nodes: new Map(snapshot(m).map((n) => [n.id, n])), root: m.root, binary: true });

function attach(m: AvlModel, parent: number, child: number | null, asLeft: boolean): void {
  node(m, parent).kids[asLeft ? 0 : 1] = child;
  if (child !== null) node(m, child).parent = parent;
}

function rotate(m: AvlModel, root: number, toRight: boolean): number {
  const top = node(m, root);
  const newRoot = (toRight ? top.kids[0] : top.kids[1])!;
  const parent = top.parent;
  attach(m, root, toRight ? node(m, newRoot).kids[1] : node(m, newRoot).kids[0], toRight);
  attach(m, newRoot, root, !toRight);
  node(m, newRoot).parent = parent;
  if (parent !== null) {
    const above = node(m, parent);
    if (above.kids[0] === root) above.kids[0] = newRoot;
    else above.kids[1] = newRoot;
  }
  return newRoot;
}

function treeRoot(m: AvlModel, from: number | null): number | null {
  let at = from;
  while (at !== null && node(m, at).parent !== null) at = node(m, at).parent;
  return at;
}

const SIDE = (left: boolean): string => (left ? 'ляво' : 'дясно');
const Side = (left: boolean): string => (left ? 'Ляво' : 'Дясно');
const sign = (bf: number): string => (bf > 0 ? `+${bf}` : String(bf));

export function heightOfAvl(m: AvlModel, id: number | null = m.root): number {
  if (id === null) return 0;
  const [l, r] = node(m, id).kids;
  return 1 + Math.max(heightOfAvl(m, l), heightOfAvl(m, r));
}

/** Level order of the keys, or of the balance factors, with the trailing nulls dropped. */
export function levelTokens(m: AvlModel, factors = false): string[] {
  if (m.root === null) return [];
  const out: string[] = [];
  const queue: (number | null)[] = [m.root];
  while (queue.length) {
    const id = queue.shift()!;
    if (id === null) {
      out.push('null');
      continue;
    }
    const n = node(m, id);
    out.push(factors ? String(n.bf) : n.val);
    queue.push(n.kids[0], n.kids[1]);
  }
  while (out.length && out[out.length - 1] === 'null') out.pop();
  return out;
}

interface Frame {
  message: string;
  kind: BstStep['kind'];
  current: number | null;
  path: number[];
  fresh: number | null;
  spot: number[];
}

function toStep(m: AvlModel, f: Frame, out: string[] = []): BstStep {
  const marks: Record<number, Mark> = {};
  f.path.forEach((id) => (marks[id] = 'path'));
  f.spot.forEach((id) => (marks[id] = 'queue'));
  if (f.fresh !== null && m.nodes.has(f.fresh)) marks[f.fresh] = 'done';
  if (f.current !== null && m.nodes.has(f.current)) marks[f.current] = 'current';
  const aux: AuxPanel[] = [{ label: 'път до корена', items: f.path.map((id) => node(m, id).val), shape: 'row' }];
  return {
    kind: f.kind,
    message: f.message,
    marks,
    aux,
    out,
    nodes: snapshot(m),
    root: m.root,
    badges: Object.fromEntries([...m.nodes.values()].map((n) => [n.id, sign(n.bf)])),
  };
}

function* rebalance(m: AvlModel, id: number, path: number[]): Generator<BstStep, number> {
  const me = node(m, id);
  const heavyLeft = me.bf === 2;
  const childId = (heavyLeft ? me.kids[0] : me.kids[1])!;
  const child = node(m, childId);
  const straight = heavyLeft ? child.bf >= 0 : child.bf <= 0;
  const letter = heavyLeft ? 'L' : 'R';
  const second = straight ? letter : heavyLeft ? 'R' : 'L';

  if (straight) {
    yield toStep(m, {
      kind: 'pop',
      message: `bFactor на ${me.val} стана ${sign(me.bf)}, а детето ${child.val} е наклонено на същата страна (${sign(child.bf)}): случаят ${letter}${second}. Една ротация ${heavyLeft ? 'надясно' : 'наляво'} около ${me.val} го оправя.`,
      current: id,
      path,
      fresh: null,
      spot: [childId],
    });
    me.bf = child.bf === 0 ? (heavyLeft ? 1 : -1) : 0;
    child.bf = child.bf === 0 ? (heavyLeft ? -1 : 1) : 0;
    const top = rotate(m, id, heavyLeft);
    m.root = treeRoot(m, top);
    yield toStep(m, {
      kind: 'visit',
      message: `${child.val} е новият корен на поддървото, ${me.val} слиза ${heavyLeft ? 'надясно' : 'наляво'}, а освободеното дете се закача на мястото му. Двата баланс фактора стават ${sign(child.bf)} и ${sign(me.bf)} — височината на поддървото ${child.bf === 0 ? 'е същата като преди вмъкването, затова нагоре не се пипа нищо' : 'се промени'}.`,
      current: null,
      path: path.filter((p) => p !== id),
      fresh: null,
      spot: [top, id],
    });
    return top;
  }

  const grandId = (heavyLeft ? child.kids[1] : child.kids[0])!;
  const grand = node(m, grandId);
  yield toStep(m, {
    kind: 'pop',
    message: `bFactor на ${me.val} стана ${sign(me.bf)}, но детето ${child.val} е наклонено на другата страна (${sign(child.bf)}): случаят ${letter}${second}. Една ротация не стига — първо ${heavyLeft ? 'наляво' : 'надясно'} около ${child.val}, после ${heavyLeft ? 'надясно' : 'наляво'} около ${me.val}.`,
    current: id,
    path,
    fresh: null,
    spot: [childId, grandId],
  });

  me.bf = grand.bf === (heavyLeft ? 1 : -1) ? (heavyLeft ? -1 : 1) : 0;
  child.bf = grand.bf === (heavyLeft ? -1 : 1) ? (heavyLeft ? 1 : -1) : 0;
  grand.bf = 0;

  rotate(m, childId, !heavyLeft);
  m.root = treeRoot(m, grandId);
  yield toStep(m, {
    kind: 'move',
    message: `Първата ротация вдига ${grand.val} над ${child.val}. Сега наклонът е в една посока и случаят е сведен до ${letter}${letter}.`,
    current: id,
    path,
    fresh: null,
    spot: [grandId, childId],
  });

  const top = rotate(m, id, heavyLeft);
  m.root = treeRoot(m, top);
  yield toStep(m, {
    kind: 'visit',
    message: `Втората ротация вдига ${grand.val} над ${me.val}: ${child.val} и ${me.val} стават негови деца с баланс фактори ${sign(child.bf)} и ${sign(me.bf)}. Три възела се преместиха, нищо друго в дървото не се пипна.`,
    current: null,
    path: path.filter((p) => p !== id),
    fresh: null,
    spot: [top, childId, id],
  });
  return top;
}

function* balanceOnInsert(m: AvlModel, from: number, previous: number): Generator<BstStep, void> {
  let at: number | null = from;
  let child: number | null = previous;
  const path: number[] = [];

  while (at !== null) {
    const me = node(m, at);
    const grew = child === me.kids[0];
    path.push(at);
    me.bf += grew ? 1 : -1;
    yield toStep(m, {
      kind: 'keep',
      message: `${Side(grew)}то поддърво на ${me.val} порасна с 1, значи bFactor става ${sign(me.bf)}.`,
      current: at,
      path,
      fresh: previous,
      spot: [],
    });

    if (me.bf === 0) {
      yield toStep(m, {
        kind: 'ok',
        message: `${me.val} се изравни: bFactor == 0 значи, че поддървото му е същата височина като преди вмъкването. Нищо над него не се променя — качването спира тук.`,
        current: at,
        path,
        fresh: previous,
        spot: [],
      });
      break;
    }

    if (me.bf === 2 || me.bf === -2) {
      at = yield* rebalance(m, at, path);
      break;
    }

    child = at;
    at = me.parent;
    if (at !== null) {
      yield toStep(m, {
        kind: 'move',
        message: `bFactor на ${me.val} е ${sign(me.bf)} — в границите, но поддървото е по-високо отпреди. Значи и родителят ${node(m, at).val} трябва да се поправи: качваме се.`,
        current: at,
        path,
        fresh: previous,
        spot: [],
      });
    } else {
      yield toStep(m, {
        kind: 'ok',
        message: `${me.val} е коренът и bFactor е ${sign(me.bf)}: цялото дърво порасна с едно ниво. Край на качването.`,
        current: null,
        path,
        fresh: previous,
        spot: [],
      });
    }
  }

  m.root = treeRoot(m, at ?? previous);
}

function* balanceOnDelete(m: AvlModel, from: number, previous: number | null): Generator<BstStep, void> {
  let at: number | null = from;
  let child: number | null = previous;
  const path: number[] = [];

  while (at !== null) {
    const me = node(m, at);
    let leftShrank: boolean;
    if (child !== null) leftShrank = child === me.kids[0];
    else if (me.kids[0] !== null) leftShrank = false;
    else if (me.kids[1] !== null) leftShrank = true;
    else leftShrank = me.bf > 0;

    path.push(at);
    me.bf += leftShrank ? -1 : 1;
    yield toStep(m, {
      kind: 'keep',
      message: `${Side(leftShrank)}то поддърво на ${me.val} намаля с 1, значи bFactor става ${sign(me.bf)}.`,
      current: at,
      path,
      fresh: null,
      spot: [],
    });

    if (me.bf === 1 || me.bf === -1) {
      yield toStep(m, {
        kind: 'ok',
        message: `bFactor на ${me.val} е ${sign(me.bf)}: поддървото му е останало същата височина (по-късият клон беше по-късият и преди). Над него нищо не се променя — спираме.`,
        current: at,
        path,
        fresh: null,
        spot: [],
      });
      break;
    }

    if (me.bf === 2 || me.bf === -2) {
      at = yield* rebalance(m, at!, path);
      if (node(m, at).bf !== 0) {
        yield toStep(m, {
          kind: 'ok',
          message: `След ротацията bFactor на ${node(m, at).val} е ${sign(node(m, at).bf)}, тоест поддървото пази височината си. При триене това е условието да спрем.`,
          current: at,
          path,
          fresh: null,
          spot: [at],
        });
        break;
      }
    }

    child = at;
    at = node(m, at).parent;
    if (at !== null) {
      yield toStep(m, {
        kind: 'move',
        message: `Поддървото под ${node(m, child).val} загуби едно ниво, затова и родителят ${node(m, at).val} се променя: качваме се. При триене една ротация може да не е последната — качването продължава до корена.`,
        current: at,
        path,
        fresh: null,
        spot: [],
      });
    }
  }

  m.root = treeRoot(m, at ?? previous);
}

export function* insertTrace(m: AvlModel, value: number): Generator<BstStep> {
  const path: number[] = [];
  if (m.root === null) {
    const id = make(m, value);
    m.root = id;
    yield toStep(m, { kind: 'ok', message: `${value} е първият ключ: става корен с bFactor 0.`, current: null, path: [], fresh: id, spot: [] });
    return;
  }

  yield toStep(m, {
    kind: 'start',
    message: `Вмъкваме ${value}. Първата част е обикновено вмъкване в наредено дърво; интересното започва след това, по пътя назад към корена.`,
    current: m.root,
    path: [],
    fresh: null,
    spot: [],
  });

  let at = m.root;
  let parent = m.root;
  for (;;) {
    parent = at;
    const me = key(m, at);
    const left = value < me;
    path.push(at);
    const next = node(m, at).kids[left ? 0 : 1];
    if (next === null) {
      yield toStep(m, {
        kind: 'keep',
        message: `${value} ${left ? '<' : '>'} ${me}, а ${SIDE(left)}то дете липсва: тук е мястото.`,
        current: at,
        path,
        fresh: null,
        spot: [],
      });
      break;
    }
    yield toStep(m, {
      kind: 'move',
      message: `${value} ${left ? '<' : '>'} ${me}: продължаваме ${left ? 'наляво' : 'надясно'}.`,
      current: next,
      path,
      fresh: null,
      spot: [],
    });
    at = next;
  }

  const fresh = make(m, value);
  attach(m, parent, fresh, value < key(m, parent));
  yield toStep(m, {
    kind: 'push',
    message: `${value} е закачен като ${SIDE(value < key(m, parent))} дете на ${node(m, parent).val}. Новото листо има bFactor 0, но всеки възел по пътя нагоре вече има с едно по-високо поддърво — затова balanceOnInsert тръгва от родителя и се качва.`,
    current: null,
    path,
    fresh,
    spot: [],
  });

  yield* balanceOnInsert(m, parent, fresh);

  yield toStep(m, {
    kind: 'ok',
    message: `Готово: височината е ${heightOfAvl(m)} при ${m.nodes.size} възела. Вмъкването плати O(h) сравнения надолу, O(h) поправки нагоре и най-много една ротация (проста или двойна).`,
    current: null,
    path: [],
    fresh,
    spot: [],
  });
}

export function* deleteTrace(m: AvlModel, value: number): Generator<BstStep> {
  const path: number[] = [];
  let at: number | null = m.root;
  while (at !== null && key(m, at) !== value) {
    path.push(at);
    at = node(m, at).kids[value < key(m, at) ? 0 : 1];
  }
  if (at === null) {
    yield toStep(m, { kind: 'error', message: `${value} няма в дървото: няма какво да се трие.`, current: null, path, fresh: null, spot: [] });
    return;
  }

  yield toStep(m, {
    kind: 'start',
    message: `Трием ${value}. Намерен е; сега въпросът е какво застава на негово място.`,
    current: at,
    path,
    fresh: null,
    spot: [],
  });

  let target = at;
  const [tl, tr] = node(m, target).kids;
  if (tl !== null && tr !== null) {
    let successor = tr;
    while (node(m, successor).kids[0] !== null) successor = node(m, successor).kids[0]!;
    yield toStep(m, {
      kind: 'move',
      message: `${value} има две деца, затова не се трие той: вземаме наследника му ${node(m, successor).val} — най-левия възел в дясното поддърво — и преписваме ключа му. После се трие наследникът, който има най-много едно дете.`,
      current: successor,
      path: [...path, target],
      fresh: null,
      spot: [target],
    });
    node(m, target).val = node(m, successor).val;
    target = successor;
  }

  const replacement = node(m, target).kids[0] ?? node(m, target).kids[1];
  const parent = node(m, target).parent;

  if (parent === null) {
    m.root = replacement;
    if (replacement !== null) {
      node(m, replacement).parent = null;
      node(m, replacement).bf = 0;
    }
    m.nodes.delete(target);
    yield toStep(m, {
      kind: 'ok',
      message: `Трие се коренът, а той има най-много едно дете: то става новият корен с bFactor 0. Няма път нагоре, затова няма и балансиране.`,
      current: null,
      path: [],
      fresh: null,
      spot: replacement === null ? [] : [replacement],
    });
    return;
  }

  const wasLeft = node(m, parent).kids[0] === target;
  attach(m, parent, replacement, wasLeft);
  m.nodes.delete(target);
  yield toStep(m, {
    kind: 'pop',
    message: `${Side(wasLeft)}то дете на ${node(m, parent).val} се маха и на мястото му застава ${replacement === null ? 'nullptr' : node(m, replacement).val}. Оттук balanceOnDelete се качва от ${node(m, parent).val}: ${SIDE(wasLeft)}то му поддърво стана по-ниско.`,
    current: parent,
    path: path.filter((id) => m.nodes.has(id)),
    fresh: null,
    spot: replacement === null ? [] : [replacement],
  });

  yield* balanceOnDelete(m, parent, replacement);
  if (replacement === null) m.root = treeRoot(m, parent);

  yield toStep(m, {
    kind: 'ok',
    message: m.root === null
      ? 'Дървото е празно.'
      : `Готово: височината е ${heightOfAvl(m)} при ${m.nodes.size} възела. Разликата с вмъкването е, че тук една ротация може да скъси поддървото — затова качването не спира след нея, а може да ротира пак, до O(log n) пъти.`,
    current: null,
    path: [],
    fresh: null,
    spot: [],
  });
}

export const drain = (gen: Generator<BstStep>): BstStep[] => [...gen];

/** The tree repeated AVL insertion builds, the same way solutions/3.cpp builds it. */
export function avlFrom(keys: number[]): AvlModel {
  const m = emptyAvl();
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
