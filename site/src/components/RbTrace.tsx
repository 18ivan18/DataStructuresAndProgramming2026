import { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import type { BstStep } from '../lib/bst';
import { treeOf } from '../lib/bst';
import { blackHeight, colorsOf, deleteTrace, emptyRb, insertTrace, snapshot } from '../lib/rb';
import { layout, type Cell } from '../lib/tree';
import { buildFrom, describeOps } from '../lib/treeops';
import { COLW, QueueView, ROWH, TreeDiagram } from './TreeDiagram';
import { TracePanel } from './TracePanel';
import { useTreeOps, type TreeOpsScenario } from './TreeOps';
import { TwoThreeDiagram } from './TwoThreeDiagram';
import { useStepper } from './useStepper';

const CASES: TreeOpsScenario[] = [
  { label: 'червено вдясно', keys: '10', op: 'insert', value: 20 },
  { label: '4-възел', keys: '10 20', op: 'insert', value: 30 },
  { label: 'две червени вляво', keys: '30 20', op: 'insert', value: 10 },
  { label: 'възходящи ключове', keys: '1 2 3 4 5 6 7', op: 'insert', value: 8 },
  { label: 'триене на лист', keys: '50 25 75 10 30 60 80', op: 'delete', value: 10 },
  { label: 'триене с наследник', keys: '50 25 75 10 30 60 80', op: 'delete', value: 50 },
  { label: 'заем отляво', keys: '20 10 30 5 15 25 35', op: 'delete', value: 20 },
];

export default function RbTrace({ view: initial = 'rb' }: { view?: 'rb' | '23' }): ReactElement {
  const [view, setView] = useState(initial);
  const { history, ops, pending, runs, inputs } = useTreeOps(CASES);

  const run = useMemo(() => {
    const model = buildFrom(emptyRb, ops, insertTrace, deleteTrace);
    const start: BstStep = {
      kind: 'start',
      message: `Дървото е построено с ${describeOps(ops)} и вече е валидно. Цветът е на връзката към бащата, затова го рисуваме върху самия възел: червен възел значи червена връзка нагоре. Черна височина: ${blackHeight(model)}.`,
      marks: {},
      aux: [{ label: 'път до корена', items: [], shape: 'row' }],
      out: [],
      nodes: snapshot(model),
      root: model.root,
      colors: colorsOf(model),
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
      label={pending?.op === 'delete' ? 'remove' : 'put'}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          {inputs}
          <div className="segmented" role="radiogroup" aria-label="Изглед">
            <button type="button" role="radio" aria-checked={view === 'rb'} onClick={() => setView('rb')}>
              червено-черно
            </button>
            <button type="button" role="radio" aria-checked={view === '23'} onClick={() => setView('23')}>
              като 2-3 дърво
            </button>
          </div>
        </>
      }
    >
      <div className="tn-side avl-path">
        <QueueView title="път до корена" items={path?.items ?? []} plain empty="още нищо" />
      </div>
      {view === '23' ? (
        <TwoThreeDiagram nodes={step.nodes} root={step.root} colors={step.colors} marks={step.marks} label={`2-3 дърво: ${history}`} minHeight={run.height} />
      ) : (
        <TreeDiagram
          nodes={step.nodes}
          cells={run.cells[index]}
          marks={step.marks}
          colors={step.colors}
          label={`червено-черно дърво: ${history}`}
          stubs={false}
          minWidth={Math.max(280, run.width)}
          minHeight={run.height}
        />
      )}
    </TracePanel>
  );
}
