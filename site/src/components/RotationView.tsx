import { useState } from 'react';
import type { ReactElement } from 'react';
import { lerp, toward, useTween, type Pt } from './useTween';

/* x, y and the three subtrees A, B, C in both shapes. The button rotates one into the other; the
   three pointers that change are drawn in the accent colour, and the in-order row underneath stays
   the same. */

const R = 18;
type Name = 'x' | 'y' | 'A' | 'B' | 'C';

const SHAPES: Record<Name, [Pt, Pt]> = {
  y: [{ x: 180, y: 54 }, { x: 250, y: 124 }],
  x: [{ x: 110, y: 124 }, { x: 180, y: 54 }],
  A: [{ x: 70, y: 194 }, { x: 110, y: 194 }],
  B: [{ x: 150, y: 194 }, { x: 210, y: 194 }],
  C: [{ x: 250, y: 194 }, { x: 290, y: 194 }],
};

const CODE = {
  right: [
    ['Node *x = y->left;', ''],
    ['y->left = x->right;', 'B минава под y'],
    ['x->right = y;', 'y слиза под x'],
    ['return x;', 'бащата вече сочи x'],
  ],
  left: [
    ['Node *y = x->right;', ''],
    ['x->right = y->left;', 'B минава под x'],
    ['y->left = x;', 'x слиза под y'],
    ['return y;', 'бащата вече сочи y'],
  ],
};

function Subtree({ at, name }: { at: Pt; name: string }): ReactElement {
  return (
    <g className="rot-sub">
      <path d={`M${at.x},${at.y - 22} L${at.x - 26},${at.y + 22} L${at.x + 26},${at.y + 22} Z`} />
      <text x={at.x} y={at.y + 8}>
        {name}
      </text>
    </g>
  );
}

function Edge({ from, to, toSub = false, changed = false }: { from: Pt; to: Pt; toSub?: boolean; changed?: boolean }): ReactElement {
  const a = toward(from, to, R);
  const b = toSub ? { x: to.x, y: to.y - 22 } : toward(to, from, R);
  return <path className={`rot-edge${changed ? ' changed' : ''}`} d={`M${a.x},${a.y} L${b.x},${b.y}`} />;
}

export default function RotationView(): ReactElement {
  const [xOnTop, setXOnTop] = useState(false);
  const t = useTween(xOnTop);
  const at = (n: Name): Pt => lerp(SHAPES[n][0], SHAPES[n][1], t);
  const [x, y, A, B, C] = (['x', 'y', 'A', 'B', 'C'] as Name[]).map(at);
  const top = xOnTop ? x : y;
  const bParent = lerp(x, y, t);
  // The code of the rotation the button runs next.
  const code = xOnTop ? CODE.left : CODE.right;

  return (
    <div className="playground rot-view">
      <div className="pg-options presets">
        <button type="button" className="rot-run" onClick={() => setXOnTop((v) => !v)}>
          {xOnTop ? 'лява ротация около x' : 'дясна ротация около y'}
        </button>
      </div>
      <div className="rot-body">
        <svg viewBox="30 0 300 226" className="rot-svg" role="img" aria-label={xOnTop ? 'x е корен: A под x, y дясно дете на x с деца B и C' : 'y е корен: x ляво дете на y с деца A и B, C дясно дете на y'}>
          <path className="rot-edge changed" d={`M${top.x},4 L${top.x},${top.y - R}`} />
          <text className="rot-label" x={top.x + 8} y={14}>
            от бащата
          </text>
          <Edge from={x} to={A} toSub />
          <Edge from={y} to={C} toSub />
          <Edge from={bParent} to={B} toSub changed />
          <Edge from={xOnTop ? x : y} to={xOnTop ? y : x} changed />
          <Subtree at={A} name="A" />
          <Subtree at={B} name="B" />
          <Subtree at={C} name="C" />
          {([['x', x], ['y', y]] as [string, Pt][]).map(([name, p]) => (
            <g key={name} className="tn-node" transform={`translate(${p.x},${p.y})`}>
              <circle r={R} />
              <text y={1}>{name}</text>
            </g>
          ))}
        </svg>
        <pre className="rot-code">
          <code>
            {code.map(([line, note]) => (
              <span key={line} className={note ? 'hl' : undefined}>
                {line}
                {note && <span className="rot-note">{`  // ${note}`}</span>}
                {'\n'}
              </span>
            ))}
          </code>
        </pre>
      </div>
      <p className="rot-inorder">
        обхождане ляво-корен-дясно: {['A', 'x', 'B', 'y', 'C'].map((s) => (
          <b key={s} className={s === s.toLowerCase() ? 'key' : 'sub'}>
            {s}
          </b>
        ))}{' '}
        — и преди, и след ротацията, значи <code>A &lt; x &lt; B &lt; y &lt; C</code> остава вярно.
      </p>
    </div>
  );
}
