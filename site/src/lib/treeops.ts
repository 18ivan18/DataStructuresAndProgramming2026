/* The history field of the balanced-tree widgets: "50 25 75 -25" builds the tree by inserting
   50, 25 and 75 and then deleting 25. A widget appends each operation it has shown, so the next one
   starts from the tree the last one left. */

export type TreeOpKind = 'insert' | 'delete';

export interface TreeOp {
  op: TreeOpKind;
  key: number;
}

export function parseOps(text: string, limit = 40): TreeOp[] {
  const ops: TreeOp[] = [];
  for (const token of text.replace(/[[\]]/g, ' ').split(/[\s,]+/)) {
    const del = token.startsWith('-');
    const key = Number(del ? token.slice(1) : token);
    if (!token || (del && token.length === 1) || !Number.isInteger(key)) continue;
    ops.push({ op: del ? 'delete' : 'insert', key });
  }
  return ops.slice(0, limit);
}

export const opToken = ({ op, key }: TreeOp): string => (op === 'delete' ? `-${key}` : String(key));

export const appendOp = (text: string, op: TreeOp): string => [text.trim(), opToken(op)].filter(Boolean).join(' ');

export function buildFrom<M>(empty: () => M, ops: TreeOp[], insert: (m: M, k: number) => Iterable<unknown>, remove: (m: M, k: number) => Iterable<unknown>): M {
  const m = empty();
  for (const { op, key } of ops) for (const _ of op === 'insert' ? insert(m, key) : remove(m, key));
  return m;
}

export function describeOps(ops: TreeOp[]): string {
  const ins = ops.filter((o) => o.op === 'insert').length;
  const del = ops.length - ins;
  const parts = [`${ins} ${ins === 1 ? 'вмъкване' : 'вмъквания'}`];
  if (del) parts.push(`${del} ${del === 1 ? 'триене' : 'триения'}`);
  return parts.join(' и ');
}
