import type { ReactElement } from 'react';
import type { Mark, TNode } from '../lib/tree';
import { twoThreeOf } from '../lib/twothree';

/* The red-black tree of a trace step drawn as the 2-3 tree it encodes: red links folded flat, so a
   black node and its red children share one box. A box with three keys is a temporary 4-node. */

const U = 34;
const ROW = 72;
const H = 30;
const RANK: Mark[] = ['current', 'bad', 'path', 'stack', 'queue', 'done', 'visited'];

export function TwoThreeDiagram({ nodes, root, colors, marks, label, minWidth = 0, minHeight = 0 }: {
  nodes: TNode[];
  root: number | null;
  colors?: Record<number, 'red' | 'black'>;
  marks: Record<number, Mark>;
  label: string;
  minWidth?: number;
  minHeight?: number;
}): ReactElement {
  const t = twoThreeOf(nodes, root, colors);
  const groups = [...t.groups.values()];
  const box = (g: (typeof groups)[number]) => {
    const w = g.keys.length * U + 8;
    return { x: 24 + g.x * U - w / 2, y: 18 + g.depth * ROW, w };
  };
  const width = Math.max(minWidth, 48 + t.width * U);
  const height = Math.max(minHeight, 36 + (t.depth + 1) * ROW - (ROW - H));

  return (
    <div className="diagram-scroll">
      <svg className="tree-diagram tt-diagram" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: `${Math.round(width * 1.35)}px` }} role="img" aria-label={label}>
        {groups.flatMap((g) => {
          const b = box(g);
          return g.kids.map((kid, i) => {
            const c = box(t.groups.get(kid)!);
            const sx = b.x + 4 + g.slots[i] * U;
            return <path key={`${g.id}-${kid}`} className="tn-edge" d={`M${sx},${b.y + H} L${c.x + c.w / 2},${c.y}`} />;
          });
        })}
        {groups.map((g) => {
          const b = box(g);
          const mark = RANK.find((m) => g.members.some((id) => marks[id] === m));
          return (
            <g key={g.id} className={`tt-node${mark ? ` ${mark}` : ''}${g.keys.length > 2 ? ' four' : ''}`}>
              <rect x={b.x} y={b.y} width={b.w} height={H} rx={8} />
              {g.keys.map((k, i) => (
                <g key={i}>
                  {i > 0 && <path className="tt-sep" d={`M${b.x + 4 + i * U},${b.y + 5} L${b.x + 4 + i * U},${b.y + H - 5}`} />}
                  <text x={b.x + 4 + i * U + U / 2} y={b.y + H / 2 + 1}>
                    {k}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
