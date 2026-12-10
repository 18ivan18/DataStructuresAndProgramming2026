import { useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { appendOp, parseOps, type TreeOp, type TreeOpKind } from '../lib/treeops';

/* Shared inputs of the AVL and red-black traces. The history field builds the starting tree; the
   two buttons run one operation on it. Pressing a button first appends the operation shown so far
   to the history, so the new one starts from the tree the previous one left. */

export interface TreeOpsScenario {
  label: string;
  keys: string;
  op: TreeOpKind;
  value: number;
}

export interface TreeOpsState {
  history: string;
  ops: TreeOp[];
  pending: TreeOp | null;
  /* Counts the button presses, so the widget can start playing the new operation right away. */
  runs: number;
  inputs: ReactElement;
}

export function useTreeOps(cases: TreeOpsScenario[]): TreeOpsState {
  const first = cases[0];
  const [history, setHistory] = useState(first.keys);
  const [pending, setPending] = useState<TreeOp | null>({ op: first.op, key: first.value });
  const [input, setInput] = useState(String(first.value));
  const [runs, setRuns] = useState(0);
  const hint = useId();
  const ops = useMemo(() => parseOps(history), [history]);

  const run = (op: TreeOpKind) => {
    const key = Number(input);
    if (!Number.isInteger(key)) return;
    if (pending) setHistory((h) => appendOp(h, pending));
    setPending({ op, key });
    setRuns((r) => r + 1);
  };

  const inputs = (
    <>
      <div className="presets" role="group" aria-label="Случаи">
        {cases.map((c) => (
          <button
            key={c.label}
            type="button"
            aria-pressed={c.keys === history && pending?.op === c.op && pending.key === c.value}
            onClick={() => {
              setHistory(c.keys);
              setPending({ op: c.op, key: c.value });
              setInput(String(c.value));
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
      <label className="param grow">
        дърво от{' '}
        <input type="text" value={history} onChange={(e) => setHistory(e.target.value)} spellCheck={false} aria-describedby={hint} />
        <span className="muted" id={hint}>
          -k трие k
        </span>
      </label>
      <label className="param">
        ключ{' '}
        <input
          type="number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') run('insert');
          }}
        />
      </label>
      <div className="presets" role="group" aria-label="Операция">
        <button type="button" onClick={() => run('insert')}>
          вмъкни
        </button>
        <button type="button" onClick={() => run('delete')}>
          изтрий
        </button>
        <button
          type="button"
          onClick={() => {
            setHistory('');
            setPending(null);
          }}
        >
          празно дърво
        </button>
      </div>
    </>
  );

  return { history, ops, pending, runs, inputs };
}
