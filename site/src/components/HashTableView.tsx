import type { ReactElement } from 'react';
import type { HashStep } from '../lib/hash';

/* One snapshot of a hash table. Above it, how the key of the operation became an index, one box per
   stage. Chaining draws a column of buckets, each with its list to the right; linear probing draws
   one row of slots. While the key is looking for its place it floats, dashed, next to the bucket or
   above the slot being read; once placed it drops in. The bucket or slot being read is amber, the
   ones already probed are grey, keys that have just moved in are green. */

const WALKING = new Set(['call', 'visit']);

function HashStrip({ step }: { step: HashStep }): ReactElement | null {
  const calc = step.hash;
  if (!calc) return null;
  // parts[0] is the key itself (std::hash<int> is the identity); every later part is one stage.
  return (
    <div className={`ht-calc${step.kind === 'hash' ? ' now' : ''}`} aria-label={`hash(${calc.key}) = ${calc.index}`}>
      <span className="ht-calc-key">{calc.key}</span>
      {calc.parts.slice(1).map(([label, value], i) => (
        <span key={i} className="ht-calc-part">
          <span className="ht-calc-arrow">
            <small>{label}</small>→
          </span>
          <span className={i === calc.parts.length - 2 ? 'ht-calc-index' : 'ht-calc-val'}>{value}</span>
        </span>
      ))}
    </div>
  );
}

export function HashTableView({ step, stats = true }: { step: HashStep; stats?: boolean }): ReactElement {
  const load = step.n / step.m;
  const ghost = step.key !== null && WALKING.has(step.kind) ? step.key : null;
  const statsLine = stats && (
    <p className="ht-stats">
      <span>
        n = <b>{step.n}</b>
      </span>
      <span>
        m = <b>{step.m}</b>
      </span>
      <span>
        запълване α = n / m = <b>{Number.isInteger(load) ? load : load.toFixed(2)}</b>
      </span>
      <span className="muted">{step.mode === 'chain' ? `удвоява при n ≥ ${step.alpha === 1 ? '' : step.alpha + '·'}m` : 'удвоява при n ≥ m / 2'}</span>
    </p>
  );

  if (step.mode === 'chain') {
    return (
      <figure className="ht ht-chain" aria-label={`Външно хеширане, ${step.m} кофи`}>
        <HashStrip step={step} />
        <ol className="ht-buckets">
          {step.table.map((bucket, i) => (
            <li key={i} className={`ht-row${i === step.at ? ' current' : ''}${step.kind === 'hash' && i === step.hash?.index ? ' target' : ''}`}>
              <span className="ht-idx">{i}</span>
              {bucket.length ? (
                <ol className="ht-list">
                  {bucket.map((key, j) => {
                    const here = i === step.at && j === step.item;
                    const passed = i === step.at && step.item !== null && j < step.item;
                    const state = here ? (step.kind === 'ok' ? 'found' : 'current') : step.fresh.includes(key) ? 'fresh' : passed ? 'passed' : '';
                    return (
                      <li key={`${j}-${key}`} className={`ht-key ${state}`}>
                        {key}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <span className="ht-null">nullptr</span>
              )}
              {ghost !== null && i === step.at && (
                <span key={`ghost-${step.item}`} className="ht-ghost">
                  {ghost}
                </span>
              )}
            </li>
          ))}
        </ol>
        {statsLine}
      </figure>
    );
  }

  return (
    <figure className="ht ht-probe" aria-label={`Линейно пробване, ${step.m} слота`}>
      <HashStrip step={step} />
      <ol className="ht-slots">
        {step.table.map((slot, i) => {
          const key = slot[0];
          const state =
            i === step.at
              ? step.kind === 'ok' && key !== undefined
                ? 'found'
                : step.kind === 'error'
                  ? 'miss'
                  : 'current'
              : i === step.gone
                ? 'gone'
                : key !== undefined && step.fresh.includes(key)
                  ? 'fresh'
                  : step.probed.includes(i)
                    ? 'passed'
                    : '';
          const target = step.kind === 'hash' && i === step.hash?.index;
          const tomb = key === '†';
          return (
            <li key={i} className={`ht-slot ${state}${key === undefined ? ' empty' : ''}${tomb ? ' tomb' : ''}${target ? ' target' : ''}`}>
              <span className="ht-above">{ghost !== null && i === step.at ? <span className="ht-ghost">{ghost}</span> : null}</span>
              <span key={key ?? 'empty'} className="ht-cell">
                {tomb ? 'изтрит' : (key ?? '')}
              </span>
              <span className="ht-idx">{i}</span>
            </li>
          );
        })}
      </ol>
      {statsLine}
    </figure>
  );
}
