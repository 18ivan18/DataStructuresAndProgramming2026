import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import type { BstStep } from '../lib/bst';
import { treeOf } from '../lib/bst';
import { mutateTrace, parseKeys, treeOfKeys, walkTrace, type Approach, type Direction } from '../lib/bstiter';
import { layout, type Cell } from '../lib/tree';
import { COLW, ROWH, TreeDiagram } from './TreeDiagram';
import { StackView } from './StackView';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

export type IteratorTask = 'moves' | 'mutation';

const PRESETS: string[] = ['50 30 70 20 40 60 80', '8 4 12 2 6 10 14', '1 2 3 4 5', '5 4 3 2 1', '10 5 15 3 7 13 17'];

export default function BstIteratorTrace({ task }: { task: IteratorTask }): ReactElement {
  const [keys, setKeys] = useState(PRESETS[0]);
  const [dir, setDir] = useState<Direction>('forward');
  const [approach, setApproach] = useState<Approach>('stack');
  const [gone, setGone] = useState('50');

  const run = useMemo(() => {
    const tree = treeOfKeys(parseKeys(keys));
    const list: BstStep[] = task === 'moves' ? [...walkTrace(tree, dir)] : [...mutateTrace(tree, Number(gone), approach)];
    const cells = list.map((s) => layout(treeOf(s.nodes, s.root)));
    const all = cells.flatMap((map) => [...map.values()]);
    const widest = Math.max(0, ...all.map((c: Cell) => c.col));
    const deepest = Math.max(0, ...all.map((c: Cell) => c.row));
    return { list, cells, width: Math.round((widest + 1) * COLW), height: Math.round((deepest + 1) * ROWH) };
  }, [task, keys, dir, approach, gone]);

  const st = useStepper(run.list, 1000);
  const index = Math.min(st.index, run.list.length - 1);
  const step = run.list[index];
  const stacks = step.aux.filter((p) => p.shape === 'stack');

  return (
    <TracePanel
      stepper={st}
      label={task === 'moves' ? (dir === 'forward' ? '++it' : '--it') : approach === 'stack' ? 'стек' : 'parent'}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          <div className="presets" role="group" aria-label="Примери">
            {PRESETS.map((preset) => (
              <button key={preset} type="button" aria-pressed={preset === keys} onClick={() => setKeys(preset)}>
                <code>{preset}</code>
              </button>
            ))}
          </div>
          <label className="param grow">
            вмъкнати ключове <input type="text" value={keys} onChange={(e) => setKeys(e.target.value)} spellCheck={false} />
          </label>
          {task === 'moves' ? (
            <div className="presets" role="group" aria-label="Посока">
              <button type="button" aria-pressed={dir === 'forward'} onClick={() => setDir('forward')}>
                напред с ++
              </button>
              <button type="button" aria-pressed={dir === 'backward'} onClick={() => setDir('backward')}>
                назад с --
              </button>
            </div>
          ) : (
            <>
              <div className="presets" role="group" aria-label="Вид итератор">
                <button type="button" aria-pressed={approach === 'stack'} onClick={() => setApproach('stack')}>
                  със стек
                </button>
                <button type="button" aria-pressed={approach === 'parent'} onClick={() => setApproach('parent')}>
                  с parent
                </button>
              </div>
              <label className="param">
                трием <input type="number" value={gone} onChange={(e) => setGone(e.target.value)} />
              </label>
            </>
          )}
        </>
      }
    >
      {stacks.length > 0 ? (
        <div className="trace-body">
          <TreeDiagram
            nodes={step.nodes}
            cells={run.cells[index]}
            marks={step.marks}
            label={`дърво: ${keys}`}
            stubs={false}
            minWidth={Math.max(280, run.width)}
            minHeight={run.height}
          />
          <div className="tn-side">
            {stacks.map((p) => (
              <StackView
                key={p.label}
                title={p.label}
                minSlots={3}
                items={p.items.map((v, i) => ({
                  key: `${i}-${v}`,
                  label: v,
                  tone: v.endsWith('✗') ? 'bad' : i === p.items.length - 1 ? 'ok' : undefined,
                }))}
              />
            ))}
          </div>
        </div>
      ) : (
        <TreeDiagram
          nodes={step.nodes}
          cells={run.cells[index]}
          marks={step.marks}
          label={`дърво: ${keys}`}
          stubs={false}
          minWidth={Math.max(280, run.width)}
          minHeight={run.height}
        />
      )}

      {step.out.length > 0 && (
        <p className="tn-out">
          <span>изход</span> <code>{step.out.join(' ')}</code>
        </p>
      )}
    </TracePanel>
  );
}
