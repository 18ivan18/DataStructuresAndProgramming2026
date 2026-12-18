import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { bitsDiff, courseHash, hashAll, hex, type HashFnId, type HashRow } from '../lib/hashfn';

/* Two texts through the same hash functions, side by side: the hash of each, and how many bits
   differ. A one-letter change flips about half the bits of FNV-1a, SHA-256 and std::hash<string>
   (the avalanche effect); std::hash<int> is the number itself and flips almost nothing. The last
   row is the course's `hash(key)`, the index the tables of week 11 put the key at. */

const PAIRS: [string, string, string][] = [
  ['една буква', 'ivan1', 'ivan2'],
  ['един бит', 'b', 'c'],
  ['кирилица', 'Иван', 'Иванов'],
  ['числа', '16', '32'],
  ['еднакви', 'hash', 'hash'],
];

const NAMES: Record<HashFnId, [string, string]> = {
  fnv: ['FNV-1a', '32 бита · бърза, за хеш таблици'],
  sha: ['SHA-256', '256 бита · криптографска'],
  std: ['std::hash<std::string>', '64 бита · g++ (libstdc++)'],
  int: ['std::hash<int>', 'самото число'],
};

const SIZES = [4, 8, 16, 32, 64];

const bin = (bytes: Uint8Array): string => Array.from(bytes, (b) => b.toString(2).padStart(8, '0')).join('');

/** The hash in hex or in bits, the digits that differ from the other one marked. */
function Digits({ row, other, bits }: { row: HashRow; other: HashRow; bits: boolean }): ReactElement {
  const show = bits ? bin : hex;
  const mine = show(row.bytes);
  const theirs = show(other.bytes);
  return (
    <code className={`hp-hex${bits ? ' bits' : ''}`}>
      {Array.from(mine, (c, i) => (
        <span key={i} className={c === theirs[i] ? undefined : 'diff'}>
          {c}
        </span>
      ))}
    </code>
  );
}

export default function HashPlayground(): ReactElement {
  const [a, setA] = useState(PAIRS[0][1]);
  const [b, setB] = useState(PAIRS[0][2]);
  const [m, setM] = useState(8);
  const [bits, setBits] = useState(false);

  const ra = useMemo(() => hashAll(a), [a]);
  const rb = useMemo(() => hashAll(b), [b]);
  const ids = ra.map((r) => r.id).filter((id) => rb.some((r) => r.id === id));
  const find = (rows: HashRow[], id: HashFnId): HashRow => rows.find((r) => r.id === id)!;

  // The course's hash takes std::hash<Key>: Key is int when the text is an int, std::string otherwise.
  const keyOf = (rows: HashRow[]): HashRow => rows.find((r) => r.id === 'int') ?? find(rows, 'std');
  const ca = courseHash(keyOf(ra).value, m);
  const cb = courseHash(keyOf(rb).value, m);

  return (
    <div className="playground hp">
      <div className="presets" role="group" aria-label="Примери">
        {PAIRS.map(([label, x, y]) => (
          <button key={label} type="button" aria-pressed={a === x && b === y} onClick={() => { setA(x); setB(y); }}>
            {label}
          </button>
        ))}
      </div>
      <div className="pg-options">
        <label className="param grow">
          текст <input type="text" value={a} onChange={(e) => setA(e.target.value)} spellCheck={false} />
        </label>
        <label className="param grow">
          сравни с <input type="text" value={b} onChange={(e) => setB(e.target.value)} spellCheck={false} />
        </label>
      </div>
      <div className="pg-options">
        <div className="segmented" role="radiogroup" aria-label="Запис">
          <button type="button" role="radio" aria-checked={!bits} onClick={() => setBits(false)}>
            hex
          </button>
          <button type="button" role="radio" aria-checked={bits} onClick={() => setBits(true)}>
            битове
          </button>
        </div>
        <small className="muted">
          {bits ? 'Всеки маркиран бит е различен.' : 'Една различна hex цифра е от 1 до 4 различни бита — затова почти всички цифри се различават, а битовете са около половината.'}
        </small>
      </div>
      <table className="hp-table">
        <thead>
          <tr>
            <th>функция</th>
            <th>хеш ({bits ? 'битове' : 'hex'})</th>
            <th>различни битове</th>
          </tr>
        </thead>
        <tbody>
          {ids.map((id) => {
            const x = find(ra, id);
            const y = find(rb, id);
            const total = x.bytes.length * 8;
            const diff = bitsDiff(x.bytes, y.bytes);
            return (
              <tr key={id}>
                <th scope="row">
                  <code>{NAMES[id][0]}</code>
                  <small>{NAMES[id][1]}</small>
                </th>
                <td>
                  <Digits row={x} other={y} bits={bits} />
                  <Digits row={y} other={x} bits={bits} />
                </td>
                <td className={`hp-bits${diff === 0 ? '' : diff < total / 8 ? ' weak' : ' good'}`}>
                  <b>{diff}</b> от {total}
                  <small>{Math.round((100 * diff) / total)}%</small>
                </td>
              </tr>
            );
          })}
          <tr className="hp-course">
            <th scope="row">
              <code>hash(key)</code>
              <small>
                от курса, <code>m =</code>{' '}
                <select value={m} onChange={(e) => setM(Number(e.target.value))} aria-label="Брой клетки m">
                  {SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </small>
            </th>
            <td colSpan={2}>
              {[ca, cb].map((c, i) => (
                <div key={i} className="hp-steps">
                  <code>
                    h = {c.h}, смесен {c.mixed}, &amp; {m - 1} → клетка <b>{c.index}</b>
                  </code>
                </div>
              ))}
              <small className="muted">{ca.index === cb.index ? (a === b ? 'един и същ ключ — едно и също място' : 'колизия: едно и също място') : 'различни клетки'}</small>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
