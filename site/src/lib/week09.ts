import type { BstStep } from './bst';
import { childrenOf, emptyTree, type AuxPanel, type Mark, type TNode, type Tree } from './tree';

/* Week 9, the two tree tasks: mirroring a tree (solutions/1.cpp) and the tree of a vector or of a
   string, with the best path in it (solutions/4.cpp and 5.cpp). */

interface Model {
  nodes: Map<number, TNode>;
  root: number | null;
  next: number;
}

const model = (tree: Tree): Model => ({
  nodes: new Map([...tree.nodes].map(([id, n]) => [id, { ...n, kids: [...n.kids] }])),
  root: tree.root,
  next: Math.max(0, ...tree.nodes.keys()) + 1,
});

const snap = (m: Model): TNode[] => [...m.nodes.values()].map((n) => ({ ...n, kids: [...n.kids] }));
const lab = (m: Model, id: number): string => m.nodes.get(id)!.val;
const kids = (m: Model, id: number): [number | null, number | null] => {
  const k = m.nodes.get(id)!.kids;
  return [k[0] ?? null, k[1] ?? null];
};
const subtree = (m: Model, id: number | null): number[] => {
  if (id === null) return [];
  const [l, r] = kids(m, id);
  return [id, ...subtree(m, l), ...subtree(m, r)];
};

export function* invertTrace(tree: Tree, mode: 'rec' | 'bfs'): Generator<BstStep> {
  const m = model(tree);
  const frames: number[] = [];
  const queue: number[] = [];
  const swapped: number[] = [];

  const marks = (current: number | null, touched: number[] = []): Record<number, Mark> => {
    const map: Record<number, Mark> = {};
    swapped.forEach((id) => (map[id] = 'visited'));
    (mode === 'rec' ? frames : queue).forEach((id) => (map[id] = mode === 'rec' ? 'path' : 'queue'));
    touched.forEach((id) => (map[id] = 'done'));
    if (current !== null) map[current] = 'current';
    return map;
  };
  const aux = (): AuxPanel[] =>
    mode === 'rec'
      ? [{ label: 'стек на извикванията', items: frames.map((id) => lab(m, id)), shape: 'stack' }]
      : [{ label: 'опашка', items: queue.map((id) => lab(m, id)), shape: 'queue' }];
  const step = (kind: BstStep['kind'], message: string, current: number | null, touched: number[] = []): BstStep => ({
    kind,
    message,
    marks: marks(current, touched),
    aux: aux(),
    out: [],
    nodes: snap(m),
    root: m.root,
  });

  if (m.root === null) {
    yield {
      kind: 'ok',
      message: 'Празно дърво: invertTree(nullptr) връща nullptr. Дъното на рекурсията е и целият отговор.',
      marks: {},
      aux: [],
      out: [],
      nodes: [],
      root: null,
      result: 'nullptr',
    };
    return;
  }

  yield step(
    'start',
    mode === 'rec'
      ? 'Обръщането на дърво е размяна на left и right във всеки възел. Рекурсивно: обръщаш двете поддървета и накрая разменяш указателите.'
      : 'Същата размяна, но с опашка: вадиш възел, разменяш му двете деца и слагаш децата в опашката. Нито едно поддърво не се обхожда два пъти.',
    m.root,
  );

  if (mode === 'rec') {
    function* go(id: number | null): Generator<BstStep> {
      if (id === null) return;
      frames.push(id);
      const [left, right] = kids(m, id);
      yield step(
        'push',
        `invertTree(${lab(m, id)}): първо слизаме наляво, после надясно, и чак след това разменяме. ${left === null && right === null ? 'Листо — няма какво да се обърне под него.' : ''}`,
        id,
      );
      yield* go(left);
      yield* go(right);
      const [l, r] = kids(m, id);
      m.nodes.get(id)!.kids = [r, l];
      frames.pop();
      swapped.push(id);
      yield step(
        'visit',
        `${lab(m, id)}: ${l === null && r === null ? 'листо, размяната на два nullptr не променя нищо' : `разменяме ${l === null ? 'nullptr' : lab(m, l)} и ${r === null ? 'nullptr' : lab(m, r)}`}. Възелът се оправя след децата си — затова рекурсията е постфиксна.`,
        null,
        [id],
      );
    }
    yield* go(m.root);
  } else {
    queue.push(m.root);
    yield step('push', `q.push(root): опашката започва с ${lab(m, m.root)}.`, m.root);
    while (queue.length) {
      const id = queue.shift()!;
      const [l, r] = kids(m, id);
      m.nodes.get(id)!.kids = [r, l];
      swapped.push(id);
      const next = [r, l].filter((k): k is number => k !== null);
      queue.push(...next);
      yield step(
        'visit',
        `Вадим ${lab(m, id)}: разменяме ${l === null ? 'nullptr' : lab(m, l)} и ${r === null ? 'nullptr' : lab(m, r)}, после слагаме в опашката ${next.length ? next.map((k) => lab(m, k)).join(' и ') : 'нищо — листо е'}.`,
        null,
        [id],
      );
    }
  }

  yield {
    kind: 'ok',
    message: `Готово: всеки възел е пипнат по веднъж, O(n) време. Паметта е ${mode === 'rec' ? 'O(h) рамки в стека на извикванията' : 'O(w) за опашката, най-широкото ниво'} — същата разлика като между DFS и BFS от седмица 7.`,
    marks: marks(null),
    aux: aux(),
    out: [],
    nodes: snap(m),
    root: m.root,
  };
}

export const parseItems = (text: string, limit = 12): string[] =>
  text
    .replace(/[[\]",]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, limit);

/** The items of a string task: every character is its own cell. */
export const parseChars = (text: string, limit = 12): string[] => text.replace(/\s+/g, '').slice(0, limit).split('');

const weight = (items: string[], target: string | null): number =>
  target === null ? items.reduce((sum, x) => sum + Number(x), 0) : items.filter((x) => x === target).length;

export function* seqTreeTrace(items: string[], target: string | null): Generator<BstStep> {
  const m: Model = { nodes: new Map(), root: null, next: 1 };
  const slices = new Map<number, [number, number]>();
  const best = new Map<number, string[]>();

  const marks = (current: number | null, built: number[] = []): Record<number, Mark> => {
    const map: Record<number, Mark> = {};
    built.forEach((id) => (map[id] = 'visited'));
    if (current !== null) map[current] = 'current';
    return map;
  };
  const step = (kind: BstStep['kind'], message: string, extra: Partial<BstStep> = {}): BstStep => ({
    kind,
    message,
    marks: {},
    aux: [],
    out: [],
    nodes: snap(m),
    root: m.root,
    tape: items,
    ...extra,
  });
  const badges = (): Record<number, string> => Object.fromEntries([...best].map(([id, path]) => [id, String(weight(path, target))]));

  if (!items.length) {
    yield step('ok', target === null ? 'Празният вектор е празното дърво: build({}) връща nullptr, а maxSumPath(nullptr) — празен вектор.' : 'Празният низ е празното дърво.', {
      kind: 'ok',
      result: 'nullptr',
      tape: [],
    });
    return;
  }

  yield step('start', `Коренът е средният елемент, после същото правило за лявата и за дясната половина. Затова inorder обхождането връща пак ${target === null ? items.join(', ') : items.join('')} — наредбата се пази от формата, не от стойностите.`, {
    at: -1,
  });

  function* build(lo: number, hi: number, depth: number, parent: number | null, side: 0 | 1): Generator<BstStep, number | null> {
    if (lo >= hi) return null;
    const middle = lo + ((hi - lo) >> 1);
    const id = m.next++;
    m.nodes.set(id, { id, val: items[middle], kids: [null, null] });
    slices.set(id, [lo, hi]);
    if (m.root === null) m.root = id;
    if (parent !== null) m.nodes.get(parent)!.kids[side] = id;
    const span = Array.from({ length: hi - lo }, (_, i) => lo + i);
    yield step('push', `${depth ? `Подредицата [${lo}, ${hi})` : 'Цялата редица'} има ${hi - lo} елемента, значи среден индекс ${middle}: ${items[middle]} става ${depth ? 'корен на това поддърво' : 'корен'}. Отляво остават ${middle - lo}, отдясно ${hi - middle - 1}.`, {
      marks: marks(id, [...m.nodes.keys()].filter((k) => k !== id)),
      at: middle,
      span,
      badges: badges(),
    });

    yield* build(lo, middle, depth + 1, id, 0);
    yield* build(middle + 1, hi, depth + 1, id, 1);
    return id;
  }

  yield* build(0, items.length, 0, null, 0);

  yield step('keep', `Дървото е готово: ${m.nodes.size} възела, височина ${1 + Math.floor(Math.log2(m.nodes.size))}. Сега втората част — ${target === null ? 'пътят от корен до листо с максимална сума' : `пътят от корен до листо с най-много срещания на ${target}`}. Решава се отдолу нагоре: всеки възел връща най-добрия път под себе си.`, {
    marks: marks(null, [...m.nodes.keys()]),
    at: -1,
    badges: badges(),
  });

  function* bestPath(id: number | null): Generator<BstStep, string[]> {
    if (id === null) return [];
    const [l, r] = kids(m, id);
    const leftPath = yield* bestPath(l);
    const rightPath = yield* bestPath(r);
    const leftWeight = weight(leftPath, target);
    const rightWeight = weight(rightPath, target);
    const chosen = leftWeight >= rightWeight ? leftPath : rightPath;
    const mine = [lab(m, id), ...chosen];
    best.set(id, mine);
    const name = target === null ? 'сума' : `срещания на ${target}`;
    yield step('visit', `${lab(m, id)}: отляво ${leftPath.length ? `${leftPath.join(target === null ? '->' : '')} с ${name} ${leftWeight}` : 'нищо'}, отдясно ${rightPath.length ? `${rightPath.join(target === null ? '->' : '')} с ${name} ${rightWeight}` : 'нищо'}. ${leftWeight >= rightWeight ? 'Лявото печели при равенство — точно както >= в кода.' : 'Дясното печели.'} Връщаме ${mine.join(target === null ? '->' : '')}.`, {
      marks: { ...marks(id, subtree(m, id).filter((k) => k !== id)) },
      at: -1,
      badges: badges(),
      out: mine,
    });
    return mine;
  }

  const answer = yield* bestPath(m.root);
  yield step('ok', `Най-добрият път е ${answer.join(target === null ? ' -> ' : '')} с ${target === null ? `сума ${weight(answer, null)}` : `${weight(answer, target)} срещания на ${target}`}. Едно постфиксно обхождане: O(n) сравнения, но слепването на пътищата прави общата работа O(n · h).`, {
    marks: marks(null, [...m.nodes.keys()]),
    at: -1,
    badges: badges(),
    out: answer,
    result: answer.join(target === null ? ' -> ' : ''),
  });
}

/** The tree the trace ends with, so a test can read its level order. */
export function treeFromStep(step: BstStep): Tree {
  return { nodes: new Map(step.nodes.map((n) => [n.id, n])), root: step.root, binary: true };
}

export function inorderOf(tree: Tree): string[] {
  const out: string[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    const node = tree.nodes.get(id);
    if (!node) return;
    walk(node.kids[0] ?? null);
    out.push(node.val);
    walk(node.kids[1] ?? null);
  };
  walk(tree.root);
  return out;
}

export const leaves = (tree: Tree): number[] => [...tree.nodes.keys()].filter((id) => childrenOf(tree, id).length === 0);

export const emptyBinary = (): Tree => emptyTree(true);
