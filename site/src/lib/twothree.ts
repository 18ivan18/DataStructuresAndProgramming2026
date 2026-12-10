import type { TNode } from './tree';

/* A red-black tree read as a 2-3 tree: every node joins the group of its parent when its link is red,
   so a black node and its red children become one 2-3 node. Mid-operation an LLRB can hold a group
   with three keys; that is the temporary 4-node the fix-up is about to split. */

export interface Group {
  id: number;
  members: number[];
  keys: string[];
  kids: number[];
  /* For each child, the gap it hangs from: 0 left of the first key, keys.length right of the last. */
  slots: number[];
  depth: number;
  x: number;
}

export interface TwoThree {
  groups: Map<number, Group>;
  root: number | null;
  width: number;
  depth: number;
}

export function twoThreeOf(nodes: TNode[], root: number | null, colors: Record<number, 'red' | 'black'> = {}): TwoThree {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const groups = new Map<number, Group>();
  const red = (id: number) => colors[id] === 'red';

  const build = (head: number, depth: number): void => {
    const g: Group = { id: head, members: [], keys: [], kids: [], slots: [], depth, x: 0 };
    groups.set(head, g);
    const walk = (id: number) => {
      const n = byId.get(id)!;
      const side = (kid: number | null) => {
        if (kid === null || !byId.has(kid)) return;
        if (red(kid)) walk(kid);
        else {
          g.kids.push(kid);
          g.slots.push(g.keys.length);
        }
      };
      side(n.kids[0] ?? null);
      g.members.push(id);
      g.keys.push(n.val);
      side(n.kids[1] ?? null);
    };
    walk(head);
    for (const kid of g.kids) build(kid, depth + 1);
  };
  if (root !== null && byId.has(root)) build(root, 0);

  // Leaves side by side in key order, every parent centred over its children.
  let cursor = 0;
  const place = (id: number): void => {
    const g = groups.get(id)!;
    if (!g.kids.length) {
      g.x = cursor + g.keys.length / 2;
      cursor += g.keys.length + 1;
      return;
    }
    g.kids.forEach(place);
    const first = groups.get(g.kids[0])!, last = groups.get(g.kids[g.kids.length - 1])!;
    g.x = (first.x + last.x) / 2;
  };
  if (root !== null && groups.size) place(root);

  const depth = Math.max(0, ...[...groups.values()].map((g) => g.depth));
  return { groups, root: groups.size ? root : null, width: Math.max(0, cursor - 1), depth };
}

/* Depth of every empty link, in 2-3 levels: one number when the 2-3 tree is perfectly balanced. */
export function nullDepths(t: TwoThree): number[] {
  const out = new Set<number>();
  for (const g of t.groups.values()) {
    const gaps = g.keys.length + 1;
    for (let slot = 0; slot < gaps; slot++) if (!g.slots.includes(slot)) out.add(g.depth + 1);
  }
  return [...out].sort((a, b) => a - b);
}
