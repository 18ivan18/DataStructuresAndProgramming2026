import { useEffect, useRef, useState } from 'react';

/* Eases a number from where it is towards 0 or 1, so a picture can interpolate positions between two
   layouts. With reduced motion it jumps. */
export function useTween(on: boolean, ms = 650): number {
  const [t, setT] = useState(on ? 1 : 0);
  const now = useRef(t);
  now.current = t;

  useEffect(() => {
    const target = on ? 1 : 0;
    const from = now.current;
    if (from === target) return;
    if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setT(target);
      return;
    }
    const start = performance.now();
    const span = ms * Math.abs(target - from);
    let frame = 0;
    const tick = (time: number) => {
      const p = Math.min(1, (time - start) / span);
      const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      setT(from + (target - from) * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, ms]);

  return t;
}

export interface Pt {
  x: number;
  y: number;
}

export const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/* The point `pad` away from `a` on the way to `b`: edges stop at the rim of a node. */
export function toward(a: Pt, b: Pt, pad: number): Pt {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  return { x: a.x + (dx / len) * pad, y: a.y + (dy / len) * pad };
}
