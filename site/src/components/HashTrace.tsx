import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { CHAIN_ALPHA, getTrace, hashFrom, parseKeys, putTrace, removeTrace, startStep, type HashFn, type HashMode, type HashStep } from '../lib/hash';
import { HashTableView } from './HashTableView';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

type Op = 'put' | 'get' | 'remove';

interface Scenario {
  label: string;
  keys: string;
  op: Op;
  value: number;
  /** Chaining: the resize threshold the case needs; the others keep the one chosen. */
  alpha?: number;
  /** The hash function the case needs; the others keep the one chosen. */
  fn?: HashFn;
}

const CASES: Record<HashMode, Scenario[]> = {
  chain: [
    { label: 'колизия', keys: '1 5 9', op: 'put', value: 13 },
    { label: 'търсене', keys: '1 5 9 13 2', op: 'get', value: 13 },
    { label: 'няма го', keys: '1 5 9 2', op: 'get', value: 17 },
    { label: 'триене', keys: '1 5 9 13', op: 'remove', value: 5 },
    { label: 'удвояване', keys: '0..39', op: 'put', value: 40, alpha: CHAIN_ALPHA },
    { label: 'удвояване при α = 1', keys: '0..3', op: 'put', value: 4, alpha: 1 },
    { label: 'кратни на 16', keys: '16 32 48', op: 'put', value: 64, fn: 'course' },
    { label: 'кратни на 16 без смесване', keys: '16 32 48', op: 'put', value: 64, fn: 'mask' },
  ],
  probe: [
    { label: 'колизия', keys: '1 9 17', op: 'put', value: 25 },
    { label: 'търсене до празно', keys: '1 9 17 25', op: 'get', value: 33 },
    { label: 'триене в клъстер', keys: '1 9 17 25', op: 'remove', value: 9 },
    { label: 'удвояване', keys: '0 1', op: 'put', value: 2 },
    { label: 'кратни на 16', keys: '16 32 48', op: 'put', value: 64, fn: 'course' },
    { label: 'кратни на 16 без смесване', keys: '16 32 48', op: 'put', value: 64, fn: 'mask' },
  ],
};

const FNS: [HashFn, string, string][] = [
  ['course', 'hash от курса', 'std::hash, смесване на битовете, & (m − 1)'],
  ['mask', 'key & (m − 1)', 'само младшите битове, без смесване'],
];

const OPS: [Op, string][] = [
  ['put', 'put'],
  ['get', 'get'],
  ['remove', 'remove'],
];

export default function HashTrace({ mode: initial = 'chain', fixed = false }: { mode?: HashMode; fixed?: boolean }): ReactElement {
  const [mode, setMode] = useState<HashMode>(initial);
  const [keys, setKeys] = useState(CASES[initial][0].keys);
  const [op, setOp] = useState<Op>(CASES[initial][0].op);
  const [value, setValue] = useState(String(CASES[initial][0].value));
  const [alpha, setAlpha] = useState(CHAIN_ALPHA);
  const [fn, setFn] = useState<HashFn>('course');

  const pick = (m: HashMode, scenario: Scenario): void => {
    setMode(m);
    setKeys(scenario.keys);
    setOp(scenario.op);
    setValue(String(scenario.value));
    if (scenario.alpha !== undefined) setAlpha(scenario.alpha);
    if (scenario.fn !== undefined) setFn(scenario.fn);
  };

  const list = useMemo((): HashStep[] => {
    const built = parseKeys(keys);
    const model = hashFrom(mode, built, alpha, fn);
    const start = startStep(model, built.length);
    const key = Number(value);
    if (!Number.isInteger(key)) return [start];
    const run = op === 'put' ? putTrace(model, key) : op === 'get' ? getTrace(model, key) : removeTrace(model, key);
    return [start, ...run];
  }, [mode, keys, op, value, alpha, fn]);

  const st = useStepper(list, 1000);
  const step = list[Math.min(st.index, list.length - 1)];

  return (
    <TracePanel
      stepper={st}
      label={op}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          {!fixed && (
            <div className="segmented" role="radiogroup" aria-label="Стратегия">
              <button type="button" role="radio" aria-checked={mode === 'chain'} onClick={() => pick('chain', CASES.chain[0])}>
                външно хеширане
              </button>
              <button type="button" role="radio" aria-checked={mode === 'probe'} onClick={() => pick('probe', CASES.probe[0])}>
                линейно пробване
              </button>
            </div>
          )}
          <div className="presets" role="group" aria-label="Случаи">
            {CASES[mode].map((scenario) => (
              <button
                key={scenario.label}
                type="button"
                aria-pressed={
                  scenario.keys === keys && scenario.op === op && String(scenario.value) === value && (scenario.alpha ?? alpha) === alpha && (scenario.fn ?? fn) === fn
                }
                onClick={() => pick(mode, scenario)}
              >
                {scenario.label}
              </button>
            ))}
          </div>
          <div className="segmented" role="radiogroup" aria-label="Хеш функция">
            {FNS.map(([id, label, what]) => (
              <button key={id} type="button" role="radio" aria-checked={fn === id} title={what} onClick={() => setFn(id)}>
                <code>{label}</code>
              </button>
            ))}
          </div>
          {mode === 'chain' && (
            <label className="param" title="Таблицата се удвоява, когато средната дължина на кофа стигне α">
              α = <b>{alpha}</b>
              <input type="range" min={1} max={10} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} aria-label="Максимално запълване α" />
              <span className="muted">{alpha === CHAIN_ALPHA ? 'като в кода' : `в кода е ${CHAIN_ALPHA}`}</span>
            </label>
          )}
          <label className="param grow">
            вмъкнати ключове <input type="text" value={keys} onChange={(e) => setKeys(e.target.value)} spellCheck={false} />
          </label>
          <div className="presets" role="group" aria-label="Операция">
            {OPS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={op === id} onClick={() => setOp(id)}>
                <code>{label}</code>
              </button>
            ))}
          </div>
          <label className="param">
            ключ <input type="number" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
        </>
      }
    >
      <HashTableView step={step} />
    </TracePanel>
  );
}
