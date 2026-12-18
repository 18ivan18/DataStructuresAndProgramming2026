import { useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import {
  alienTrace,
  anagramsTrace,
  commonWordTrace,
  longestTrace,
  nearbyTrace,
  parseInts,
  parsePoints,
  parseWords,
  pointsTrace,
  twoSumTrace,
  type TaskStep,
} from '../lib/week11';
import { TokenTape } from './TokenTape';
import { TracePanel } from './TracePanel';
import { useStepper } from './useStepper';

export type Week11Task = 'alien' | 'twosum' | 'word' | 'anagrams' | 'nearby' | 'longest' | 'points';

/* Each task has a main input (the array, the paragraph, the words, the string, the points) and
   at most one parameter (the target, the banned words, the alphabet, k). Presets set both. */
const PRESETS: Record<Week11Task, [string, string][]> = {
  twosum: [
    ['2 7 11 15', '9'],
    ['3 2 4', '6'],
    ['3 3', '6'],
    ['-3 4 3 90', '0'],
    ['1 2 3', '100'],
  ],
  word: [
    ['Bob hit a ball, the hit BALL flew far after it was hit.', 'hit'],
    ['a.', ''],
    ['Bob. hIt, baLl', 'bob hit'],
    ['b b a a a', ''],
  ],
  alien: [
    ['hello leetcode', 'hlabcdefgijkmnopqrstuvwxyz'],
    ['word world row', 'worldabcefghijkmnpqstuvxyz'],
    ['apple app', 'abcdefghijklmnopqrstuvwxyz'],
    ['app apple', 'abcdefghijklmnopqrstuvwxyz'],
  ],
  nearby: [
    ['1 2 3 1', '3'],
    ['1 0 1 1', '1'],
    ['1 2 3 1 2 3', '2'],
    ['1 2 3 1', '2'],
  ],
  anagrams: [
    ['eat tea tan ate nat bat', ''],
    ['aab abb bba baa', ''],
    ['listen silent enlist google gogole cat', ''],
  ],
  longest: [
    ['abcabcbb', ''],
    ['pwwkew', ''],
    ['abba', ''],
    ['dvdf', ''],
    ['bbbbb', ''],
  ],
  points: [
    ['1 1, 3 2, 5 3, 4 1, 2 3, 1 4', ''],
    ['1 1, 2 2, 3 3', ''],
    ['2 1, 2 5, 2 -3, 0 0', ''],
    ['-1 -1, 0 0, 1 1, 1 0', ''],
  ],
};

const LABELS: Record<Week11Task, [string, string]> = {
  twosum: ['nums', 'target'],
  word: ['paragraph', 'banned'],
  alien: ['words', 'order'],
  nearby: ['nums', 'k'],
  anagrams: ['words', ''],
  longest: ['s', ''],
  points: ['points', ''],
};

function run(task: Week11Task, input: string, param: string): TaskStep[] {
  switch (task) {
    case 'twosum':
      return [...twoSumTrace(parseInts(input), Number(param) || 0)];
    case 'word':
      return [...commonWordTrace(input.slice(0, 200), parseWords(param))];
    case 'alien':
      return [...alienTrace(parseWords(input, 8), param.trim().toLowerCase() || 'abcdefghijklmnopqrstuvwxyz')];
    case 'nearby':
      return [...nearbyTrace(parseInts(input), Math.max(0, Number(param) || 0))];
    case 'anagrams':
      return [...anagramsTrace(parseWords(input, 10))];
    case 'longest':
      return [...longestTrace(input.slice(0, 24))];
    case 'points':
      return [...pointsTrace(parsePoints(input, 8))];
  }
}

export function MapView({ step }: { step: TaskStep }): ReactElement {
  return (
    <figure className="hm-view" aria-label={step.mapTitle}>
      <figcaption>{step.mapTitle}</figcaption>
      {step.map.length ? (
        <ul className="hm-entries">
          {step.map.map(([key, value]) => (
            <li key={key} className={step.hot.includes(key) ? (step.kind === 'ok' ? 'found' : 'hot') : undefined}>
              <code>{key}</code>
              <span>{value}</span>
            </li>
          ))}
          {step.miss.map((key) => (
            <li key={`miss-${key}`} className="miss">
              <code>{key}</code>
              <span>няма го</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hm-empty">
          {step.miss.length ? (
            <>
              <code>{step.miss.join(', ')}</code> — няма го
            </>
          ) : (
            'празна'
          )}
        </p>
      )}
    </figure>
  );
}

/* Task 7: the points on a grid, p in amber, the points on the line being counted in green and the
   line itself through them. */
export function PointsPlot({ step }: { step: TaskStep }): ReactElement | null {
  const clip = useId();
  const pts = step.tape.map((t) => t.slice(1, -1).split(',').map(Number) as [number, number]);
  if (!pts.length) return null;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  const W = 260;
  const span = Math.max(x1 - x0, y1 - y0, 1);
  const k = W / span;
  const H = (y1 - y0) * k;
  const sx = (x: number): number => (x - x0) * k;
  const sy = (y: number): number => H - (y - y0) * k;
  const line = step.matched.length >= 2 ? [pts[step.matched[0]], pts[step.matched[1]]] : null;
  let seg: [number, number, number, number] | null = null;
  if (line) {
    // The whole line across the plot: walk from the first point both ways along the direction.
    const [[ax, ay], [bx, by]] = line;
    const t = 4 * span;
    const [dx, dy] = [bx - ax, by - ay];
    const len = Math.hypot(dx, dy) || 1;
    seg = [sx(ax - (dx / len) * t), sy(ay - (dy / len) * t), sx(ax + (dx / len) * t), sy(ay + (dy / len) * t)];
  }
  return (
    <svg className="mp-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Точките в равнината">
      <clipPath id={clip}>
        <rect width={W} height={H} />
      </clipPath>
      {span <= 30 && Array.from({ length: x1 - x0 + 1 }, (_, i) => (
        <line key={`x${i}`} className="mp-grid" x1={sx(x0 + i)} x2={sx(x0 + i)} y1={0} y2={H} />
      ))}
      {span <= 30 && Array.from({ length: y1 - y0 + 1 }, (_, i) => (
        <line key={`y${i}`} className="mp-grid" y1={sy(y0 + i)} y2={sy(y0 + i)} x1={0} x2={W} />
      ))}
      {seg && <line className="mp-line" x1={seg[0]} y1={seg[1]} x2={seg[2]} y2={seg[3]} clipPath={`url(#${clip})`} />}
      {pts.map(([x, y], i) => (
        <circle key={i} cx={sx(x)} cy={sy(y)} r={i === step.at ? 7 : 5.5} className={`mp-pt${i === step.at ? ' p' : step.matched.includes(i) ? ' on' : ''}`} />
      ))}
    </svg>
  );
}

export default function Week11TaskTrace({ task }: { task: Week11Task }): ReactElement {
  const [input, setInput] = useState(PRESETS[task][0][0]);
  const [param, setParam] = useState(PRESETS[task][0][1]);
  const list = useMemo(() => run(task, input, param), [task, input, param]);
  const st = useStepper(list, 900);
  const step = list[Math.min(st.index, list.length - 1)];
  const [inputLabel, paramLabel] = LABELS[task];

  return (
    <TracePanel
      stepper={st}
      label={task}
      message={step.message}
      kind={step.kind}
      inputs={
        <>
          <div className="presets" role="group" aria-label="Примери">
            {PRESETS[task].map(([a, b]) => (
              <button
                key={`${a}|${b}`}
                type="button"
                aria-pressed={a === input && b === param}
                onClick={() => {
                  setInput(a);
                  setParam(b);
                }}
              >
                <code>{a.length > 28 ? `${a.slice(0, 26)}…` : a}</code>
              </button>
            ))}
          </div>
          <label className="param grow">
            {inputLabel} <input type="text" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
          </label>
          {paramLabel && (
            <label className={task === 'alien' || task === 'word' ? 'param grow' : 'param'}>
              {paramLabel} <input type="text" value={param} onChange={(e) => setParam(e.target.value)} spellCheck={false} />
            </label>
          )}
        </>
      }
    >
      <TokenTape tokens={step.tape} at={step.at} matched={step.matched} bad={step.bad} />
      {task === 'points' && <PointsPlot step={step} />}
      <div className="hm-side">
        <MapView step={step} />
        {step.set && (
          <figure className="hm-view">
            <figcaption>{step.setTitle}</figcaption>
            {step.set.length ? (
              <ul className="hm-entries hm-set">
                {step.set.map((item, i) => (
                  <li key={`${i}-${item}`} className={step.hot.includes(item) ? 'hot' : undefined}>
                    <code>{item}</code>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hm-empty">празно</p>
            )}
          </figure>
        )}
      </div>
      {step.result !== undefined && (
        <p className="tn-out">
          <span>{step.kind === 'ok' || step.kind === 'error' ? 'отговор' : 'засега'}</span> <code>{step.result || '—'}</code>
        </p>
      )}
    </TracePanel>
  );
}
