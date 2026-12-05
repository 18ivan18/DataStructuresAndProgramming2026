import type { BstStep } from './bst';
import { bstFromInsertions, parseValues } from './bst';
import type { Mark, TNode, Tree } from './tree';

export type Direction = 'forward' | 'backward';
export type Approach = 'parent' | 'stack';

export interface IterModel {
  nodes: Map<number, TNode>;
  root: number | null;
  parent: Map<number, number | null>;
}

export const parseKeys = (text: string): number[] => parseValues(text);

export const treeOfKeys = (keys: number[]): Tree => {
  const unique: number[] = [];
  for (const k of keys) if (!unique.includes(k)) unique.push(k);
  return bstFromInsertions(unique);
};

export function modelOf(tree: Tree): IterModel {
  const nodes = new Map<number, TNode>();
  const parent = new Map<number, number | null>();
  const walk = (id: number | null, up: number | null): void => {
    if (id === null) return;
    const node = tree.nodes.get(id)!;
    nodes.set(id, { ...node, kids: [...node.kids] });
    parent.set(id, up);
    walk(node.kids[0] ?? null, id);
    walk(node.kids[1] ?? null, id);
  };
  walk(tree.root, null);
  return { nodes, root: tree.root, parent };
}

const snap = (m: IterModel): TNode[] => [...m.nodes.values()].map((n) => ({ ...n, kids: [...n.kids] }));
const key = (m: IterModel, id: number): number => Number(m.nodes.get(id)!.val);
const lab = (m: IterModel, id: number): string => m.nodes.get(id)!.val;
const kid = (m: IterModel, id: number, slot: 0 | 1): number | null => m.nodes.get(id)!.kids[slot] ?? null;

export function edgeOf(m: IterModel, from: number, slot: 0 | 1): { to: number; path: number[] } {
  const path: number[] = [];
  let at = from;
  let step = kid(m, at, slot);
  while (step !== null) {
    path.push(step);
    at = step;
    step = kid(m, at, slot);
  }
  return { to: at, path };
}

export interface Hop {
  to: number | null;
  path: number[];
  how: 'descend' | 'climb';
}

export function hop(m: IterModel, from: number, dir: Direction): Hop {
  const down: 0 | 1 = dir === 'forward' ? 1 : 0;
  const back: 0 | 1 = dir === 'forward' ? 0 : 1;
  const branch = kid(m, from, down);
  if (branch !== null) {
    const { to, path } = edgeOf(m, branch, back);
    return { to, path: [branch, ...path], how: 'descend' };
  }
  const path: number[] = [];
  let node = from;
  let up = m.parent.get(from) ?? null;
  while (up !== null && kid(m, up, down) === node) {
    path.push(up);
    node = up;
    up = m.parent.get(up) ?? null;
  }
  if (up !== null) path.push(up);
  return { to: up, path, how: 'climb' };
}

export function firstOf(m: IterModel, dir: Direction): { to: number | null; path: number[] } {
  if (m.root === null) return { to: null, path: [] };
  const side: 0 | 1 = dir === 'forward' ? 0 : 1;
  const { to, path } = edgeOf(m, m.root, side);
  return { to, path: [m.root, ...path] };
}

export function inorder(m: IterModel): number[] {
  const out: number[] = [];
  const walk = (id: number | null): void => {
    if (id === null) return;
    walk(kid(m, id, 0));
    out.push(id);
    walk(kid(m, id, 1));
  };
  walk(m.root);
  return out;
}

function transplant(m: IterModel, from: number, to: number | null): void {
  const up = m.parent.get(from) ?? null;
  if (up === null) m.root = to;
  else {
    const node = m.nodes.get(up)!;
    node.kids = [node.kids[0] === from ? to : node.kids[0], node.kids[1] === from ? to : node.kids[1]];
  }
  if (to !== null) m.parent.set(to, up);
}

export function erase(m: IterModel, id: number): void {
  const left = kid(m, id, 0);
  const right = kid(m, id, 1);
  if (left === null) transplant(m, id, right);
  else if (right === null) transplant(m, id, left);
  else {
    const heir = edgeOf(m, right, 0).to;
    if ((m.parent.get(heir) ?? null) !== id) {
      transplant(m, heir, kid(m, heir, 1));
      const node = m.nodes.get(heir)!;
      node.kids = [node.kids[0], right];
      m.parent.set(right, heir);
    }
    transplant(m, id, heir);
    const node = m.nodes.get(heir)!;
    node.kids = [left, node.kids[1]];
    m.parent.set(left, heir);
  }
  m.nodes.delete(id);
  m.parent.delete(id);
}

export function findKey(m: IterModel, value: number): number | null {
  let at = m.root;
  while (at !== null && key(m, at) !== value) at = kid(m, at, value < key(m, at) ? 0 : 1);
  return at;
}

const step = (
  m: IterModel,
  kind: BstStep['kind'],
  message: string,
  marks: Record<number, Mark>,
  out: string[],
  aux: BstStep['aux'] = [],
): BstStep => ({ kind, message, marks, aux, out: [...out], nodes: snap(m), root: m.root });

const marksOf = (current: number | null, seen: number[], path: number[], bad: number[] = []): Record<number, Mark> => {
  const map: Record<number, Mark> = {};
  seen.forEach((id) => (map[id] = 'visited'));
  path.forEach((id) => (map[id] = 'path'));
  bad.forEach((id) => (map[id] = 'bad'));
  if (current !== null) map[current] = 'current';
  return map;
};

const WAY: Record<Direction, { op: string; word: string; other: string; tail: (last: string) => string }> = {
  forward: {
    op: '++it',
    word: 'наследник',
    other: 'дясно',
    tail: (last) => `Значи ${last} е последният — итераторът става end().`,
  },
  backward: {
    op: '--it',
    word: 'предшественик',
    other: 'ляво',
    tail: (last) => `Значи ${last} е първият — по-назад няма накъде, а --begin() е undefined behavior.`,
  },
};

export function* walkTrace(tree: Tree, dir: Direction): Generator<BstStep> {
  const m = modelOf(tree);
  const way = WAY[dir];
  const seen: number[] = [];
  const out: string[] = [];

  if (m.root === null) {
    yield step(m, 'ok', 'Празно дърво: begin() и end() съвпадат, затова цикълът не се върти нито веднъж.', {}, out);
    return;
  }

  yield step(
    m,
    'start',
    `Итераторът е един указател към възел — без стек. Целият ред се получава от връзките left, right и parent. ${
      dir === 'forward' ? 'begin()' : '--end()'
    } е ${dir === 'forward' ? 'най-левият' : 'най-десният'} възел.`,
    marksOf(null, [], []),
    out,
  );

  const first = firstOf(m, dir);
  yield step(
    m,
    'move',
    `Слизаме от корена все на${dir === 'forward' ? 'ляво' : 'дясно'}, докато има дете: стигаме ${lab(m, first.to!)}. Това е O(h) само веднъж, в началото.`,
    marksOf(first.to, [], first.path),
    out,
  );

  let at: number | null = first.to;
  while (at !== null) {
    out.push(lab(m, at));
    seen.push(at);
    yield step(m, 'visit', `*it дава ${lab(m, at)}.`, marksOf(at, seen.slice(0, -1), []), out);

    const next: Hop = hop(m, at, dir);
    if (next.to === null) {
      yield step(
        m,
        'ok',
        `${way.op} от ${lab(m, at)}: няма ${way.other} дете и качването стига до корена, без да завие. ${way.tail(
          lab(m, at),
        )}`,
        marksOf(null, seen, next.path),
        out,
      );
      break;
    }
    yield step(
      m,
      'move',
      next.how === 'descend'
        ? `${way.op}: ${lab(m, at)} има ${way.other} дете, затова ${way.word}ът е най-${
            dir === 'forward' ? 'левият' : 'десният'
          } възел на това поддърво — ${lab(m, next.to)}.`
        : `${way.op}: ${lab(m, at)} няма ${way.other} дете, затова се качваме, докато сме ${way.other} дете. Първият завой е ${lab(m, next.to)}.`,
      marksOf(next.to, seen, next.path),
      out,
    );
    at = next.to;
  }

  const total = inorder(m).length;
  yield step(
    m,
    'keep',
    `Цялото обхождане: ${total} възела, всяко ребро се минава най-много два пъти, значи O(n) за целия цикъл и O(1) памет за итератора.`,
    marksOf(null, seen, []),
    out,
  );
}

export function* mutateTrace(tree: Tree, goneKey: number, approach: Approach, before = 2): Generator<BstStep> {
  const m = modelOf(tree);
  const out: string[] = [];
  const seen: number[] = [];

  if (m.root === null) {
    yield step(m, 'ok', 'Празно дърво: няма какво да се обхожда и няма какво да се трие.', {}, out);
    return;
  }

  const stack: number[] = [];
  const pushEdge = (from: number | null): void => {
    let at = from;
    while (at !== null) {
      stack.push(at);
      at = kid(m, at, 0);
    }
  };
  const panel = (bad: number[]): BstStep['aux'] =>
    approach === 'stack'
      ? [{ label: 'стек', items: stack.map((id) => (bad.includes(id) ? `${lab(m, id)} ✗` : lab(m, id))), shape: 'stack' as const }]
      : [{ label: 'итератор', items: [], shape: 'row' as const }];

  if (approach === 'stack') pushEdge(m.root);

  yield step(
    m,
    'start',
    approach === 'stack'
      ? 'Итераторът със стек пази целия ляв ръб предварително. Докато дървото не се променя, това работи.'
      : 'Итераторът с parent пази само текущия възел. Нищо не е записано предварително, затова няма какво да остарее.',
    marksOf(null, [], approach === 'stack' ? stack : []),
    out,
    panel([]),
  );

  let at: number | null;
  if (approach === 'stack') {
    at = stack.length ? stack[stack.length - 1] : null;
  } else {
    at = firstOf(m, 'forward').to;
  }

  let taken = 0;
  while (at !== null && taken < before) {
    out.push(lab(m, at));
    seen.push(at);
    taken++;
    yield step(m, 'visit', `*it дава ${lab(m, at)}.`, marksOf(at, seen.slice(0, -1), approach === 'stack' ? stack : []), out, panel([]));

    if (approach === 'stack') {
      stack.pop();
      pushEdge(kid(m, at, 1));
      at = stack.length ? stack[stack.length - 1] : null;
    } else {
      at = hop(m, at, 'forward').to;
    }
  }

  const gone = findKey(m, goneKey);
  if (gone === null) {
    yield step(
      m,
      'keep',
      `${goneKey} го няма в дървото, затова нищо не се трие. Пробвай ключ от дървото, за да видиш разликата между двата итератора.`,
      marksOf(at, seen, approach === 'stack' ? stack : []),
      out,
      panel([]),
    );
  } else {
    const held = at;
    const wasCurrent = held === gone;
    yield step(
      m,
      'pop',
      `Сега трием ${goneKey} по време на обхождането. Възелът се освобождава; останалите възли не се местят, само се презакачат.`,
      marksOf(held, seen, [], [gone]),
      out,
      panel([gone]),
    );

    erase(m, gone);

    if (approach === 'stack') {
      const stale = stack.filter((id) => !m.nodes.has(id));
      const shown: BstStep['aux'] = [
        { label: 'стек', items: stack.map((id) => (m.nodes.has(id) ? lab(m, id) : `${goneKey} ✗`)), shape: 'stack' },
      ];
      if (stale.length > 0) {
        yield step(
          m,
          'error',
          `Стекът още пази ${goneKey} — възелът е изтрит, а указателят остава в стека. Следващото next() ще го прочете: това е висящ указател, undefined behavior.`,
          marksOf(null, seen, [], []),
          out,
          shown,
        );
        yield step(
          m,
          'keep',
          'Затова итераторът със стек не преживява промяна на дървото: той е копие на част от пътя, направено в миналото.',
          marksOf(null, seen, [], []),
          out,
          shown,
        );
        return;
      }
      yield step(
        m,
        'keep',
        `Този път ${goneKey} не беше в стека, затова обхождането продължава по случайност. Пробвай ключ, който още не е посетен.`,
        marksOf(at, seen, stack),
        out,
        panel([]),
      );
    } else if (wasCurrent) {
      yield step(
        m,
        'keep',
        `Изтрихме точно възела, на който стои итераторът — единственият случай, в който той става невалиден. Затова erase връща итератор към следващия: it = tree.erase(it).`,
        marksOf(null, seen, []),
        out,
        panel([]),
      );
      at = null;
      for (const id of inorder(m)) {
        if (!seen.includes(id)) {
          at = id;
          break;
        }
      }
    } else {
      yield step(
        m,
        'keep',
        `Итераторът стои на ${lab(m, held!)} и този възел не е пипнат: указателят му е валиден, а връзките нагоре са обновени. Точно това гарантира и std::map.`,
        marksOf(held, seen, []),
        out,
        panel([]),
      );
    }
  }

  while (at !== null) {
    out.push(lab(m, at));
    seen.push(at);
    yield step(m, 'visit', `*it дава ${lab(m, at)}.`, marksOf(at, seen.slice(0, -1), []), out, panel([]));
    at = hop(m, at, 'forward').to;
  }

  yield step(
    m,
    'ok',
    `Обхождането завърши: ${out.join(', ')}. Останалите възли са ${inorder(m).length} и редът им е ненарушен.`,
    marksOf(null, seen, []),
    out,
    panel([]),
  );
}
