import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { clusterBreakTrace, type DeleteWay } from '../lib/hash';
import { HashTableView } from './HashTableView';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

/* One table done on paper, one remove, three ways to do it, and then the search that shows whether
   the way was right: emptying the slot loses 11, a `deleted` flag or putting the cluster back keeps it. */

const WAYS: [DeleteWay, string][] = [
  ['naive', 'просто изпразваме'],
  ['tomb', 'флаг deleted'],
  ['course', 'вмъкваме клъстера наново'],
];

export default function ClusterBreak(): ReactElement {
  const [way, setWay] = useState<DeleteWay>('naive');
  const list = useMemo(() => clusterBreakTrace(way), [way]);
  const st = useStepper(list, 1100);
  const step = list[Math.min(st.index, list.length - 1)];
  return (
    <TracePanel
      stepper={st}
      label="remove(13), get(11)"
      message={step.message}
      kind={step.kind}
      inputs={
        <div className="segmented" role="radiogroup" aria-label="Как трием">
          {WAYS.map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={way === id} onClick={() => setWay(id)}>
              {label}
            </button>
          ))}
        </div>
      }
    >
      <HashTableView step={step} stats={false} />
    </TracePanel>
  );
}
