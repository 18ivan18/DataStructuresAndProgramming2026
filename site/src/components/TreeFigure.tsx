import type { ReactElement } from 'react';
import { layout, parseLevelArray, type Mark } from '../lib/tree';
import { TreeDiagram } from './TreeDiagram';

/* A fixed binary tree for the notes, given in level order like "[5,3,8,null,null,1,9]". `bad` marks
   the nodes the caption talks about. */
export default function TreeFigure({ tree, bad = [], caption }: { tree: string; bad?: string[]; caption: string }): ReactElement {
  const parsed = parseLevelArray(tree);
  const nodes = [...parsed.nodes.values()];
  const marks: Record<number, Mark> = {};
  for (const n of nodes) if (bad.includes(n.val)) marks[n.id] = 'bad';
  return (
    <figure className="tree-figure">
      <TreeDiagram nodes={nodes} cells={layout(parsed)} marks={marks} label={caption} stubs={false} minWidth={220} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
