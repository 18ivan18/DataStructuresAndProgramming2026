import { useState } from 'react';
import type { ReactElement } from 'react';
import { lerp, toward, useTween, type Pt } from './useTween';

/* A black node with one or two red children, and the same keys pulled up into one node of a 2-3
   tree. The button folds the red links away: the red children slide up beside their parent and the
   subtrees hang from the merged node. */

const R = 17;
const STUB = 30;

interface Fragment {
  title: string;
  note: string;
  keys: { name: string; red: boolean; open: Pt; shut: Pt }[];
  /* One subtree per gap between keys: who it hangs from when open, and where it ends in both shapes. */
  subs: { from: number; open: Pt; shut: Pt }[];
}

const THREE: Fragment = {
  title: '3-възел',
  note: 'един червен: два ключа a, b',
  keys: [
    { name: 'a', red: true, open: { x: 100, y: 104 }, shut: { x: 120, y: 54 } },
    { name: 'b', red: false, open: { x: 150, y: 44 }, shut: { x: 160, y: 54 } },
  ],
  subs: [
    { from: 0, open: { x: 75, y: 160 }, shut: { x: 95, y: 130 } },
    { from: 0, open: { x: 125, y: 160 }, shut: { x: 140, y: 130 } },
    { from: 1, open: { x: 190, y: 100 }, shut: { x: 185, y: 130 } },
  ],
};

const FOUR: Fragment = {
  title: '4-възел',
  note: 'два червени: три ключа a, b, c',
  keys: [
    { name: 'a', red: true, open: { x: 100, y: 104 }, shut: { x: 100, y: 54 } },
    { name: 'b', red: false, open: { x: 150, y: 44 }, shut: { x: 150, y: 54 } },
    { name: 'c', red: true, open: { x: 200, y: 104 }, shut: { x: 200, y: 54 } },
  ],
  subs: [
    { from: 0, open: { x: 75, y: 160 }, shut: { x: 70, y: 130 } },
    { from: 0, open: { x: 125, y: 160 }, shut: { x: 120, y: 130 } },
    { from: 2, open: { x: 175, y: 160 }, shut: { x: 180, y: 130 } },
    { from: 2, open: { x: 225, y: 160 }, shut: { x: 230, y: 130 } },
  ],
};

function Fragment({ f, t }: { f: Fragment; t: number }): ReactElement {
  const keys = f.keys.map((k) => ({ ...k, at: lerp(k.open, k.shut, t) }));
  const black = keys.find((k) => !k.red)!;
  const xs = keys.map((k) => k.shut.x);
  const box = { x: Math.min(...xs) - R - 8, y: keys[0].shut.y - R - 8, w: Math.max(...xs) - Math.min(...xs) + 2 * R + 16, h: 2 * R + 16 };
  // Once folded, a subtree hangs from the bottom edge of the merged node, between its two keys.
  const hang = (i: number): Pt => {
    const left = keys[Math.max(0, i - 1)].shut.x, right = keys[Math.min(keys.length - 1, i)].shut.x;
    return { x: i === 0 ? left - R * 0.7 : i === keys.length ? right + R * 0.7 : (left + right) / 2, y: box.y + box.h };
  };
  const label = `${f.title}: ${f.note}`;

  return (
    <figure className="tt-frag">
      <svg viewBox="40 10 220 190" role="img" aria-label={label}>
        <rect className="tt-box" x={box.x} y={box.y} width={box.w} height={box.h} rx={22} style={{ opacity: t }} />
        {f.subs.map((s, i) => {
          const end = lerp(s.open, s.shut, t);
          const fromOpen = toward(keys[s.from].at, end, R);
          const start = lerp(fromOpen, hang(i), t);
          return (
            <g key={i} className="rot-sub tt-sub">
              <path className="rot-edge" d={`M${start.x},${start.y} L${end.x},${end.y - 12}`} />
              <path d={`M${end.x},${end.y - 12} L${end.x - 13},${end.y + STUB - 12} L${end.x + 13},${end.y + STUB - 12} Z`} />
            </g>
          );
        })}
        {keys
          .filter((k) => k.red)
          .map((k) => {
            const a = toward(black.at, k.at, R), b = toward(k.at, black.at, R);
            return <path key={k.name} className="tn-edge rb-link" d={`M${a.x},${a.y} L${b.x},${b.y}`} style={{ opacity: 1 - t }} />;
          })}
        {keys.map((k) => (
          <g key={k.name} className={`tn-node rb rb-${k.red ? 'red' : 'black'} tt-key`} transform={`translate(${k.at.x},${k.at.y})`}>
            <circle className="tn-disc" r={R} />
            <text y={1}>{k.name}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        <b>{f.title}</b> — {f.note}
      </figcaption>
    </figure>
  );
}

export default function TwoThreeView(): ReactElement {
  const [folded, setFolded] = useState(false);
  const t = useTween(folded);
  return (
    <div className="playground tt-view">
      <div className="pg-options">
        <div className="segmented" role="radiogroup" aria-label="Изглед">
          <button type="button" role="radio" aria-checked={!folded} onClick={() => setFolded(false)}>
            червено-черно дърво
          </button>
          <button type="button" role="radio" aria-checked={folded} onClick={() => setFolded(true)}>
            2-3 дърво
          </button>
        </div>
      </div>
      <div className="tt-row">
        <Fragment f={THREE} t={t} />
        <Fragment f={FOUR} t={t} />
      </div>
    </div>
  );
}
