import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { LOOP_CODE, LOOP_NAME, loopTrace, opsTrace, parseCells, parseOps, type IterStep, type LoopMode } from '../lib/iter';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

const MODES: LoopMode[] = ['index', 'iterator', 'range', 'desugar'];

const OP_PRESETS = ['++it ++it *it it-begin', 'it+=2 *it it[1] end-it', '++it it++ *it it==end', '*it --it it<end'];

function Cells({ values, at, done }: { values: string[]; at: number; done: number[] }): ReactElement {
  return (
    <ol className="tape it-cells" aria-label={`Вектор: ${values.join(', ')}`}>
      {values.map((value, i) => (
        <li key={i} className={`tape-cell ${i === at ? 'current' : done.includes(i) ? 'done' : 'todo'}`} aria-current={i === at ? 'step' : undefined}>
          {value}
        </li>
      ))}
      <li className={`tape-cell it-end${at === values.length ? ' current' : ''}`} aria-current={at === values.length ? 'step' : undefined}>
        end()
      </li>
    </ol>
  );
}

function State({ step }: { step: IterStep }): ReactElement {
  return (
    <ul className="it-state">
      {step.state.map(([name, value]) => (
        <li key={name}>
          <code>{name}</code>
          <b>{value}</b>
        </li>
      ))}
    </ul>
  );
}

export default function IteratorTrace({ task }: { task: 'loops' | 'ops' }): ReactElement {
  const [input, setInput] = useState(task === 'loops' ? '11 22 33 44' : '11 22 33 44 55');
  const [mode, setMode] = useState<LoopMode>('iterator');
  const [ops, setOps] = useState(OP_PRESETS[0]);

  const values = useMemo(() => parseCells(input), [input]);
  const steps = useMemo(
    () => (task === 'loops' ? [...loopTrace(values, mode)] : [...opsTrace(values, parseOps(ops))]),
    [task, values, mode, ops],
  );

  const st = useStepper(steps, 900);
  const step = st.step;

  return (
    <TracePanel
      stepper={st}
      label={task === 'loops' ? `цикъл ${LOOP_NAME[mode]}` : 'операции на итератор'}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          <label className="param grow">
            вектор <input type="text" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
          </label>
          {task === 'loops' ? (
            <div className="presets" role="group" aria-label="Вид на цикъла">
              {MODES.map((m) => (
                <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>
                  {LOOP_NAME[m]}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="presets" role="group" aria-label="Примери">
                {OP_PRESETS.map((preset) => (
                  <button key={preset} type="button" aria-pressed={preset === ops} onClick={() => setOps(preset)}>
                    <code>{preset}</code>
                  </button>
                ))}
              </div>
              <label className="param grow">
                операции <input type="text" value={ops} onChange={(e) => setOps(e.target.value)} spellCheck={false} />
              </label>
            </>
          )}
        </>
      }
    >
      {task === 'loops' ? (
        <div className="trace-body">
          <pre className="code" aria-label={`Цикъл ${LOOP_NAME[mode]}`}>
            {LOOP_CODE[mode].map((line, i) => (
              <span key={i} className={`code-line${step.line === i + 1 ? ' current' : ''}`}>
                {line}
                {'\n'}
              </span>
            ))}
          </pre>
          <div className="tn-side">
            <State step={step} />
          </div>
        </div>
      ) : (
        <State step={step} />
      )}

      <Cells values={values} at={step.at} done={step.done} />

      {step.returned !== undefined && (
        <p className="tn-out">
          <span>връща</span> <code>{step.returned}</code>
        </p>
      )}
      {task === 'loops' && (
        <p className="tn-out">
          <span>изход</span> <code>{step.out.length ? step.out.join(' ') : '—'}</code>
        </p>
      )}
    </TracePanel>
  );
}
