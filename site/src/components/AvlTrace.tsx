import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { avlFrom, deleteTrace, insertTrace, parseKeys } from '../lib/avl';
import type { BstStep } from '../lib/bst';
import { treeOf } from '../lib/bst';
import { layout, type Cell } from '../lib/tree';
import { COLW, QueueView, ROWH, TreeDiagram } from './TreeDiagram';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

interface Scenario {
  label: string;
  keys: string;
  op: 'insert' | 'delete';
  value: number;
}

const CASES: Scenario[] = [
  { label: 'LL', keys: '30 20 40 10 25', op: 'insert', value: 5 },
  { label: 'RR', keys: '20 10 30 25 40', op: 'insert', value: 50 },
  { label: 'LR', keys: '30 20 40 10 25', op: 'insert', value: 22 },
  { label: 'RL', keys: '30 20 40 35 50', op: 'insert', value: 32 },
  { label: 'без ротация', keys: '1 2 3 4 5 6 7', op: 'insert', value: 8 },
  { label: 'триене с наследник', keys: '50 25 75 10 30 60 80 5 15', op: 'delete', value: 25 },
  { label: 'триене с две ротации', keys: '21 6 40 11 7 4 10 25 30 20 16 24 15', op: 'delete', value: 7 },
];

export default function AvlTrace(): ReactElement {
  const [keys, setKeys] = useState(CASES[0].keys);
  const [op, setOp] = useState<'insert' | 'delete'>(CASES[0].op);
  const [value, setValue] = useState(String(CASES[0].value));

  const run = useMemo(() => {
    const model = avlFrom(parseKeys(keys));
    const start: BstStep = {
      kind: 'start',
      message: `Дървото е построено с ${parseKeys(keys).length} вмъквания и вече е балансирано: значката на всеки възел е bFactor — височината на лявото поддърво минус височината на дясното. Позволени са само -1, 0 и +1.`,
      marks: {},
      aux: [{ label: 'път до корена', items: [], shape: 'row' }],
      out: [],
      nodes: [...model.nodes.values()].map((n) => ({ id: n.id, val: n.val, kids: [...n.kids] })),
      root: model.root,
      badges: Object.fromEntries([...model.nodes.values()].map((n) => [n.id, n.bf > 0 ? `+${n.bf}` : String(n.bf)])),
    };
    const key = Number(value);
    const rest = Number.isInteger(key) ? [...(op === 'insert' ? insertTrace(model, key) : deleteTrace(model, key))] : [];
    const list = [start, ...rest];
    const cells = list.map((step) => layout(treeOf(step.nodes, step.root)));
    const all = cells.flatMap((map) => [...map.values()]);
    const widest = Math.max(0, ...all.map((c: Cell) => c.col));
    const deepest = Math.max(0, ...all.map((c: Cell) => c.row));
    return { list, cells, width: Math.round((widest + 1) * COLW), height: Math.round((deepest + 1) * ROWH) };
  }, [keys, op, value]);

  const st = useStepper(run.list, 1100);
  const index = Math.min(st.index, run.list.length - 1);
  const step = run.list[index];
  const path = step.aux.find((p) => p.shape === 'row');

  return (
    <TracePanel
      stepper={st}
      label={op === 'insert' ? 'вмъкване' : 'триене'}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          <div className="presets" role="group" aria-label="Случаи">
            {CASES.map((scenario) => (
              <button
                key={scenario.label}
                type="button"
                aria-pressed={scenario.keys === keys && scenario.op === op && String(scenario.value) === value}
                onClick={() => {
                  setKeys(scenario.keys);
                  setOp(scenario.op);
                  setValue(String(scenario.value));
                }}
              >
                {scenario.label}
              </button>
            ))}
          </div>
          <label className="param grow">
            вмъкнати ключове <input type="text" value={keys} onChange={(e) => setKeys(e.target.value)} spellCheck={false} />
          </label>
          <div className="presets" role="group" aria-label="Операция">
            <button type="button" aria-pressed={op === 'insert'} onClick={() => setOp('insert')}>
              вмъкване
            </button>
            <button type="button" aria-pressed={op === 'delete'} onClick={() => setOp('delete')}>
              триене
            </button>
          </div>
          <label className="param">
            ключ <input type="number" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
        </>
      }
    >
      <div className="tn-side avl-path">
        <QueueView title="път до корена" items={path?.items ?? []} plain empty="още нищо" />
      </div>
      <TreeDiagram
        nodes={step.nodes}
        cells={run.cells[index]}
        marks={step.marks}
        badges={step.badges}
        label={`AVL дърво: ${keys}`}
        stubs={false}
        minWidth={Math.max(280, run.width)}
        minHeight={run.height}
      />
    </TracePanel>
  );
}
