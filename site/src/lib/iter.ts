import type { TreeKind } from './tree';

/* The week 9 iterator widgets: the three loops over implementation/Vector, the same loop with the
   sugar of the range-based for taken off, and the random access operators one call at a time. */

export type LoopMode = 'index' | 'iterator' | 'range' | 'desugar';

export interface IterStep {
  kind: TreeKind;
  message: string;
  /** 1-based line of the listing of this mode. */
  line: number;
  /** Where the cursor stands; `values.length` is end(). */
  at: number;
  /** Cells already printed. */
  done: number[];
  out: string[];
  state: [string, string][];
  /** What the expression of this step produced. */
  returned?: string;
}

export const LOOP_CODE: Record<LoopMode, string[]> = {
  index: ['for (int i = 0; i < v.size(); i++)', '{', '    std::cout << v[i] << " ";', '}'],
  iterator: ['for (Vector<int>::Iterator it = v.begin(); it != v.end(); ++it)', '{', '    std::cout << *it << " ";', '}'],
  range: ['for (const int &x : v)', '{', '    std::cout << x << " ";', '}'],
  desugar: [
    '{',
    '    using std::begin;',
    '    using std::end;',
    '',
    '    Vector<int>::Iterator __end = end(v);',
    '',
    '    for (Vector<int>::Iterator __loop = begin(v); __loop != __end; __loop++)',
    '    {',
    '        const int &x = *__loop;',
    '        std::cout << x << " ";',
    '    }',
    '}',
  ],
};

export const LOOP_NAME: Record<LoopMode, string> = {
  index: 'по индекс',
  iterator: 'с итератор',
  range: 'range-based',
  desugar: 'разгънат',
};

/** The name the mode gives to the cursor, and to the position after the last element. */
const CURSOR: Record<LoopMode, [string, string]> = {
  index: ['i', 'v.size()'],
  iterator: ['it', 'v.end()'],
  range: ['__loop', '__end'],
  desugar: ['__loop', '__end'],
};

export const parseCells = (text: string, limit = 12): string[] =>
  text
    .replace(/[[\]]/g, ' ')
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, limit);

export function* loopTrace(values: string[], mode: LoopMode): Generator<IterStep> {
  const n = values.length;
  const [cursor, stop] = CURSOR[mode];
  const done: number[] = [];
  const out: string[] = [];
  const head = mode === 'desugar' ? 7 : 1;
  const bodyLine = mode === 'desugar' ? 10 : 3;
  const deref = mode === 'index' ? `v[${cursor}]` : mode === 'iterator' ? `*${cursor}` : 'x';

  const state = (at: number): [string, string][] => [
    [cursor, String(at)],
    [stop, String(n)],
    [deref, at < n ? values[at] : '—'],
  ];
  const step = (kind: TreeKind, line: number, at: number, message: string, returned?: string): IterStep => ({
    kind,
    message,
    line,
    at,
    done: [...done],
    out: [...out],
    state: state(at),
    returned,
  });

  if (mode === 'desugar') {
    yield step('start', 5, n, `end(v) се извиква веднъж, преди цикъла: __end сочи зад последния елемент, индекс ${n}. Затова промяна на вектора по време на цикъла оставя __end висящ.`);
  }
  yield step(
    'start',
    head,
    0,
    mode === 'index'
      ? `int i = 0: цикълът знае, че елементите се броят от 0 и че краят е v.size(). Това знание е за вектор — за списък или дърво същият цикъл не се пише.`
      : mode === 'iterator'
        ? `it = v.begin(): итераторът сочи първия елемент. Цикълът вече не знае нищо за представянето — само че има begin(), end(), ++ и *.`
        : `__loop = begin(v): range-based for няма свое поведение. Той създава скрит итератор и сравнява с __end — нищо повече.`,
  );

  for (let at = 0; ; at++) {
    const more = at < n;
    yield step(
      more ? 'keep' : 'ok',
      head,
      at,
      mode === 'index'
        ? `${at} < ${n} е ${more ? 'истина' : 'лъжа'}${more ? ': влизаме в тялото.' : ': цикълът свършва.'}`
        : `${cursor} != ${stop}: ${at} ${more ? '≠' : '=='} ${n}, значи ${more ? 'продължаваме' : 'цикълът свършва'}. Сравнението е между позиции, не между стойности.`,
    );
    if (!more) break;

    if (mode === 'desugar') {
      yield step('move', 9, at, `const int &x = *__loop;: дереференцирането връща ${values[at]}. Тялото на цикъла вижда само x — скритият итератор не се появява никъде в кода, който пишеш.`, values[at]);
    }
    done.push(at);
    out.push(values[at]);
    yield step('visit', bodyLine, at, `std::cout << ${deref} извежда ${values[at]}.`, values[at]);
    yield step(
      'move',
      head,
      at + 1,
      mode === 'index'
        ? `i++: индексът става ${at + 1}.`
        : `${mode === 'iterator' ? '++it' : '__loop++'}: итераторът се мести една позиция напред, на ${at + 1}. За вектор това е едно събиране на индекс; за списък би било node = node->next.`,
    );
  }

  yield {
    kind: 'ok',
    message: n
      ? `Готово: ${out.join(' ')}. ${mode === 'index' ? 'Цикълът работи, но е вързан за индекси — само за структура с произволен достъп.' : 'Същият изход като другите два цикъла, а кодът не знае нищо за вътрешното представяне.'}`
      : 'Празен вектор: begin() == end(), затова тялото не се изпълнява нито веднъж. Точно заради този случай условието се проверява преди тялото.',
    line: mode === 'desugar' ? 12 : 4,
    at: n,
    done: [...done],
    out: [...out],
    state: state(n),
  };
}

export type OpKind = 'inc' | 'postInc' | 'dec' | 'postDec' | 'plus' | 'minus' | 'deref' | 'index' | 'distance' | 'endDistance' | 'eqEnd' | 'ltEnd';

export interface IterOp {
  text: string;
  kind: OpKind;
  n?: number;
}

const OP_TABLE: [RegExp, OpKind][] = [
  [/^\+\+it$/, 'inc'],
  [/^it\+\+$/, 'postInc'],
  [/^--it$/, 'dec'],
  [/^it--$/, 'postDec'],
  [/^it\+=(\d+)$/, 'plus'],
  [/^it-=(\d+)$/, 'minus'],
  [/^\*it$/, 'deref'],
  [/^it\[(\d+)\]$/, 'index'],
  [/^it-begin$/, 'distance'],
  [/^end-it$/, 'endDistance'],
  [/^it==end$/, 'eqEnd'],
  [/^it<end$/, 'ltEnd'],
];

export function parseOps(text: string, limit = 12): IterOp[] {
  const words = text
    .replace(/it\s*([+-])=\s*(\d+)/g, 'it$1=$2')
    .replace(/it\s*\[\s*(\d+)\s*\]/g, 'it[$1]')
    .replace(/it\s*-\s*begin/g, 'it-begin')
    .replace(/end\s*-\s*it/g, 'end-it')
    .replace(/it\s*(==|<)\s*end/g, 'it$1end')
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, limit);
  const ops: IterOp[] = [];
  for (const word of words) {
    for (const [pattern, kind] of OP_TABLE) {
      const found = word.match(pattern);
      if (found) {
        ops.push({ text: word, kind, n: found[1] === undefined ? undefined : Number(found[1]) });
        break;
      }
    }
  }
  return ops;
}

export function* opsTrace(values: string[], ops: IterOp[]): Generator<IterStep> {
  const n = values.length;
  const state = (at: number): [string, string][] => [
    ['it', String(at)],
    ['v.end()', String(n)],
    ['*it', at < n ? values[at] : '—'],
  ];
  const step = (kind: TreeKind, at: number, message: string, returned?: string): IterStep => ({
    kind,
    message,
    line: 0,
    at,
    done: [],
    out: [],
    state: state(at),
    returned,
  });

  let at = 0;
  yield step('start', at, `Vector<int>::Iterator it = v.begin(); — итераторът е позиция: указател към вектора и индекс ${at}. Всяка операция по-долу е сметка с този индекс, затова е O(1).`);

  for (const op of ops) {
    const value = (i: number): string => values[i];
    const outside = (to: number): boolean => to < 0 || to > n;
    switch (op.kind) {
      case 'inc':
      case 'postInc':
      case 'dec':
      case 'postDec':
      case 'plus':
      case 'minus': {
        const by = op.kind === 'inc' || op.kind === 'postInc' ? 1 : op.kind === 'dec' || op.kind === 'postDec' ? -1 : op.kind === 'plus' ? (op.n ?? 0) : -(op.n ?? 0);
        const to = at + by;
        if (outside(to)) {
          yield step('error', at, `${op.text} би изкарал итератора извън [begin, end] — индекс ${to}. Това е undefined behavior: итераторът не пази граници, затова не мърдаме.`);
          break;
        }
        const old = at;
        at = to;
        const post = op.kind === 'postInc' || op.kind === 'postDec';
        yield step(
          'move',
          at,
          post
            ? `${op.text} мести итератора на ${at}, но връща копие на старата позиция ${old}. Затова постфиксният вариант прави един излишен обект — в цикъл се предпочита префиксният.`
            : `${op.text}: позицията става ${at}${at < n ? `, където стои ${value(at)}` : ' — това е end(), зад последния елемент'}.`,
          post ? String(old) : undefined,
        );
        break;
      }
      case 'deref': {
        if (at >= n) {
          yield step('error', at, '*it при it == end() е undefined behavior — зад последния елемент няма стойност. В този Vector operator[] проверява и хвърля std::out_of_range, но на стандартните контейнери няма кой да провери.');
          break;
        }
        yield step('visit', at, `*it връща ${value(at)} — реда return (*v)[i];. Дереференцирането не мести нищо.`, value(at));
        break;
      }
      case 'index': {
        const to = at + (op.n ?? 0);
        if (to < 0 || to >= n) {
          yield step('error', at, `${op.text} сочи индекс ${to}, а елементите са ${n}: пак undefined behavior.`);
          break;
        }
        yield step('visit', at, `${op.text} е *(it + ${op.n}): връща ${value(to)}, без да мести итератора. Такъв оператор има само random access итератор.`, value(to));
        break;
      }
      case 'distance': {
        yield step('keep', at, `it - v.begin() връща ${at}: разликата на два итератора е difference_type, тоест std::ptrdiff_t, а не итератор.`, String(at));
        break;
      }
      case 'endDistance': {
        yield step('keep', at, `v.end() - it връща ${n - at} — колко елемента остават. Само за random access итератор това е една операция вместо обхождане.`, String(n - at));
        break;
      }
      case 'eqEnd': {
        yield step('keep', at, `it == v.end() е ${at === n ? 'истина' : 'лъжа'}: сравняват се позициите ${at} и ${n}, не стойности.`, at === n ? 'true' : 'false');
        break;
      }
      case 'ltEnd': {
        yield step('keep', at, `it < v.end() е ${at < n ? 'истина' : 'лъжа'}. Подреждане с < има пак само random access итераторът — за списък "по-рано" не се проверява с едно сравнение.`, at < n ? 'true' : 'false');
        break;
      }
    }
  }

  yield step('ok', at, `Край: итераторът стои на ${at} от ${n}. Целият клас Iterator е указател към вектора плюс този индекс — затова всяка операция е O(1), а копието е евтино.`);
}
