import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import type { BstStep } from '../lib/bst';
import { treeOf } from '../lib/bst';
import { layout, parseLevelArray, type Cell } from '../lib/tree';
import { invertTrace, parseChars, parseItems, seqTreeTrace } from '../lib/week09';
import { COLW, QueueView, ROWH, TreeDiagram } from './TreeDiagram';
import { StackView } from './StackView';
import { TokenTape } from './TokenTape';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

export type Week09Task = 'invert' | 'vector' | 'string';

const DEFAULT_INPUT: Record<Week09Task, string> = {
  invert: '4 2 7 1 3 6 9',
  vector: '1 2 3 4 5 6',
  string: 'aaXXX',
};

const PRESETS: Record<Week09Task, string[]> = {
  invert: ['4 2 7 1 3 6 9', '2 1 3', '1 2 3 null 5', '1 null 2 null 3'],
  vector: ['1 2 3 4 5 6', '10 1 1 1 1', '3 9 20 15 7', '1 2', '7'],
  string: ['aaXXX', 'abcde', 'abracadabra', 'ab'],
};

const LABEL: Record<Week09Task, string> = {
  invert: 'дърво',
  vector: 'вектор',
  string: 'низ',
};

export default function Week09TaskTrace({ task }: { task: Week09Task }): ReactElement {
  const [input, setInput] = useState(DEFAULT_INPUT[task]);
  const [mode, setMode] = useState<'rec' | 'bfs'>('rec');
  const [target, setTarget] = useState('X');

  const run = useMemo(() => {
    const list: BstStep[] =
      task === 'invert'
        ? [...invertTrace(parseLevelArray(input), mode)]
        : task === 'vector'
          ? [...seqTreeTrace(parseItems(input), null)]
          : [...seqTreeTrace(parseChars(input), target.slice(0, 1) || 'a')];
    const cells = list.map((step) => layout(treeOf(step.nodes, step.root)));
    const all = cells.flatMap((map) => [...map.values()]);
    const widest = Math.max(0, ...all.map((c: Cell) => c.col));
    const deepest = Math.max(0, ...all.map((c: Cell) => c.row));
    return { list, cells, width: Math.round((widest + 1) * COLW), height: Math.round((deepest + 1) * ROWH) };
  }, [task, input, mode, target]);

  const st = useStepper(run.list, 900);
  const index = Math.min(st.index, run.list.length - 1);
  const step = run.list[index];
  const stacks = step.aux.filter((p) => p.shape === 'stack');
  const queues = step.aux.filter((p) => p.shape === 'queue');

  const diagram = (
    <TreeDiagram
      nodes={step.nodes}
      cells={run.cells[index]}
      marks={step.marks}
      badges={step.badges}
      label={`${LABEL[task]}: ${input}`}
      stubs={task === 'invert'}
      minWidth={Math.max(260, run.width)}
      minHeight={run.height}
    />
  );

  return (
    <TracePanel
      stepper={st}
      label={task}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          <div className="presets" role="group" aria-label="Примери">
            {PRESETS[task].map((preset) => (
              <button key={preset} type="button" aria-pressed={preset === input} onClick={() => setInput(preset)}>
                <code>{preset}</code>
              </button>
            ))}
          </div>
          <label className="param grow">
            {LABEL[task]} <input type="text" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
          </label>
          {task === 'invert' && (
            <div className="presets" role="group" aria-label="Начин">
              <button type="button" aria-pressed={mode === 'rec'} onClick={() => setMode('rec')}>
                рекурсивно
              </button>
              <button type="button" aria-pressed={mode === 'bfs'} onClick={() => setMode('bfs')}>
                с опашка
              </button>
            </div>
          )}
          {task === 'string' && (
            <label className="param">
              символ <input type="text" value={target} maxLength={1} onChange={(e) => setTarget(e.target.value)} spellCheck={false} />
            </label>
          )}
        </>
      }
    >
      {step.tape !== undefined && step.tape.length > 0 && <TokenTape tokens={step.tape} at={step.at ?? -1} matched={step.span ?? []} />}

      {stacks.length || queues.length ? (
        <div className="trace-body">
          {diagram}
          <div className="tn-side">
            {stacks.map((p) => (
              <StackView
                key={p.label}
                title={p.label}
                minSlots={3}
                items={p.items.map((v, i) => ({ key: `${i}-${v}`, label: v, tone: i === p.items.length - 1 ? 'ok' : undefined }))}
              />
            ))}
            {queues.map((p) => (
              <QueueView key={p.label} title={p.label} items={p.items} />
            ))}
          </div>
        </div>
      ) : (
        diagram
      )}

      {step.out.length > 0 && (
        <p className="tn-out">
          <span>{task === 'invert' ? 'резултат' : 'най-добър път'}</span> <code>{step.out.join(task === 'string' ? '' : ' -> ')}</code>
        </p>
      )}
      {step.result !== undefined && (
        <p className="tn-out">
          <span>отговор</span> <code>{step.result}</code>
        </p>
      )}
    </TracePanel>
  );
}
