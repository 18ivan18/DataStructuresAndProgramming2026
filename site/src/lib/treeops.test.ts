import { describe, expect, it } from 'vitest';
import { deleteTrace as avlDelete, emptyAvl, insertTrace as avlInsert, treeOfAvl } from './avl';
import { deleteTrace as rbDelete, emptyRb, insertTrace as rbInsert, keysInOrder } from './rb';
import { appendOp, buildFrom, describeOps, parseOps } from './treeops';
import { inorderValues } from './bst';

describe('tree operation history', () => {
  it('reads plain keys as inserts and -k as a delete of k', () => {
    expect(parseOps('50 25, [75] -25')).toEqual([
      { op: 'insert', key: 50 },
      { op: 'insert', key: 25 },
      { op: 'insert', key: 75 },
      { op: 'delete', key: 25 },
    ]);
    expect(parseOps('- x 3.5 7')).toEqual([{ op: 'insert', key: 7 }]);
  });

  it('appends the operation just shown, so the next one starts from its result', () => {
    expect(appendOp('', { op: 'insert', key: 4 })).toBe('4');
    expect(appendOp('1 2 ', { op: 'delete', key: 2 })).toBe('1 2 -2');
  });

  it('builds the same tree the shown operation left behind', () => {
    const shown = emptyAvl();
    for (const k of [50, 25, 75, 10, 30]) [...avlInsert(shown, k)];
    [...avlDelete(shown, 25)];
    const rebuilt = buildFrom(emptyAvl, parseOps('50 25 75 10 30 -25'), avlInsert, avlDelete);
    expect(inorderValues(treeOfAvl(rebuilt))).toEqual(inorderValues(treeOfAvl(shown)));
    expect(inorderValues(treeOfAvl(rebuilt))).toEqual([10, 30, 50, 75]);

    const rb = buildFrom(emptyRb, parseOps('1 2 3 4 5 -3'), rbInsert, rbDelete);
    expect(keysInOrder(rb)).toEqual([1, 2, 4, 5]);
  });

  it('describes the history in the start message', () => {
    expect(describeOps(parseOps('1 2 -1'))).toBe('2 вмъквания и 1 триене');
    expect(describeOps(parseOps('1'))).toBe('1 вмъкване');
  });
});
