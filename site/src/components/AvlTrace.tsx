import { useEffect, useMemo } from 'react';
import type { ReactElement } from 'react';
import { deleteTrace, emptyAvl, insertTrace } from '../lib/avl';
import type { BstStep } from '../lib/bst';
import { treeOf } from '../lib/bst';
import { layout, type Cell } from '../lib/tree';
import { buildFrom, describeOps } from '../lib/treeops';
import { COLW, QueueView, ROWH, TreeDiagram } from './TreeDiagram';
import { TracePanel } from './TracePanel';
import { useTreeOps, type TreeOpsScenario } from './TreeOps';
import { useStepper } from './useStepper';

const CASES: TreeOpsScenario[] = [
  { label: 'LL', keys: '30 20 40 10 25', op: 'insert', value: 5 },
  { label: 'RR', keys: '20 10 30 25 40', op: 'insert', value: 50 },
  { label: 'LR', keys: '30 20 40 10 25', op: 'insert', value: 22 },
  { label: 'RL', keys: '30 20 40 35 50', op: 'insert', value: 32 },
  { label: 'без ротация', keys: '1 2 3 4 5 6 7', op: 'insert', value: 8 },
  { label: 'триене с наследник', keys: '50 25 75 10 30 60 80 5 15', op: 'delete', value: 25 },
  { label: 'триене с две ротации', keys: '21 6 40 11 7 4 10 25 30 20 16 24 15', op: 'delete', value: 7 },
];

export default function AvlTrace(): ReactElement {
  const { history, ops, pending, runs, inputs } = useTreeOps(CASES);

  const run = useMemo(() => {
    const model = buildFrom(emptyAvl, ops, insertTrace, deleteTrace);
    const start: BstStep = {
      kind: 'start',
      message: `Дървото е построено с ${describeOps(ops)} и вече е балансирано: значката на всеки възел е bFactor — височината на лявото поддърво минус височината на дясното. Позволени са само -1, 0 и +1.`,
      marks: {},
      aux: [{ label: 'път до корена', items: [], shape: 'row' }],
      out: [],
      nodes: [...model.nodes.values()].map((n) => ({ id: n.id, val: n.val, kids: [...n.kids] })),
      root: model.root,
      badges: Object.fromEntries([...model.nodes.values()].map((n) => [n.id, n.bf > 0 ? `+${n.bf}` : String(n.bf)])),
    };
    const rest = pending ? [...(pending.op === 'insert' ? insertTrace(model, pending.key) : deleteTrace(model, pending.key))] : [];
    const list = [start, ...rest];
    const cells = list.map((step) => layout(treeOf(step.nodes, step.root)));
    const all = cells.flatMap((map) => [...map.values()]);
    const widest = Math.max(0, ...all.map((c: Cell) => c.col));
    const deepest = Math.max(0, ...all.map((c: Cell) => c.row));
    return { list, cells, width: Math.round((widest + 1) * COLW), height: Math.round((deepest + 1) * ROWH) };
  }, [ops, pending]);

  const st = useStepper(run.list, 1100);
  // A press of вмъкни or изтрий plays the new operation; the presets wait for ▶ as before.
  useEffect(() => {
    if (runs > 0) st.toggle();
  }, [runs]);
  const index = Math.min(st.index, run.list.length - 1);
  const step = run.list[index];
  const path = step.aux.find((p) => p.shape === 'row');

  return (
    <TracePanel
      stepper={st}
      label={pending?.op === 'delete' ? 'триене' : 'вмъкване'}
      message={step.message}
      kind={step.kind}
      inputs={inputs}
    >
      <div className="tn-side avl-path">
        <QueueView title="път до корена" items={path?.items ?? []} plain empty="още нищо" />
      </div>
      <TreeDiagram
        nodes={step.nodes}
        cells={run.cells[index]}
        marks={step.marks}
        badges={step.badges}
        label={`AVL дърво: ${history}`}
        stubs={false}
        minWidth={Math.max(280, run.width)}
        minHeight={run.height}
      />
    </TracePanel>
  );
}
