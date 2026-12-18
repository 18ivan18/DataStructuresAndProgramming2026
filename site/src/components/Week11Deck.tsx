import { useMemo } from 'react';
import type { ReactElement } from 'react';
import ClusterBreak from './ClusterBreak';
import HashPlayground from './HashPlayground';
import HashTrace from './HashTrace';
import { Deck, type Slide } from './Deck';

const GOOD: [string, string][] = [
  ['Детерминистична', 'един и същ ключ — винаги един и същ хеш'],
  ['Лавинен ефект', 'една сменена буква сменя около половината битове'],
  ['Устойчива на колизии', 'трудно е да се намерят два ключа с еднакъв хеш'],
  ['Еднопосочна', 'по хеша не може да се възстанови ключът'],
];

const STRATEGIES: [string, string, string][] = [
  ['Къде са данните', 'в списъци извън таблицата', 'в самата таблица'],
  ['Колизия', 'списъкът расте', 'търсим следваща свободна клетка'],
  ['Запълване α', 'може и над 1 (курсът: до 10)', 'винаги под 1 (курсът: до ½)'],
  ['Триене', 'лесно: махаме от списъка', 'трудно: клъстерът се къса'],
  ['Памет', 'указатели на всеки елемент', 'празни клетки'],
  ['Кеш', 'разпръснато в паметта', 'съседни клетки'],
];

const COST: [string, string, string][] = [
  ['Външно хеширане', '1 + α/2', 'α'],
  ['Линейно пробване', '½(1 + 1/(1-α))', '½(1 + 1/(1-α)²)'],
];

const MAPS: [string, string, string][] = [
  ['Структура', 'червено-черно дърво', 'хеш таблица'],
  ['Операции', 'O(log n)', 'O(1) очаквано, O(n) най-лошо'],
  ['Обхождане', 'сортирано', 'произволно'],
  ['Иска от ключа', 'operator<', 'std::hash и operator=='],
  ['Интервали, lower_bound', 'да', 'не'],
];

const SLIDES = (notes: string, quiz: string): Slide[] => [
  {
    id: 'slide-cover',
    title: 'Хеш таблици',
    cover: true,
    content: (
      <>
        <p className="sl-eyebrow">Седмица 11 · Структури от данни и програмиране</p>
        <p className="sl-lede">
          Дървото търси ключа за O(log n). Хеш таблицата го <b>пресмята</b>: функция превръща ключа в индекс, а достъпът до масив е O(1). Цялото изкуство е какво
          правим, когато два ключа поискат един и същ индекс.
        </p>
        <p className="muted small">← → листат · F е цял екран · Esc връща към бележките</p>
      </>
    ),
  },
  {
    id: 'slide-idea',
    title: 'Ключ → индекс',
    content: (
      <>
        <p>
          <b>Хеш функцията</b> превръща ключа в число — хеш код. Взет по модул броя на клетките, той е индексът на ключа в масива. Два ключа с един и същ индекс
          са <b>колизия</b>.
        </p>
        <ul>
          <li>
            <b>map</b> пази двойки ключ-стойност, <b>set</b> — само ключове.
          </li>
          <li>
            Операции: <code>put</code>, <code>get</code>, <code>remove</code> — O(1) очаквано, O(n) в най-лошия случай.
          </li>
          <li>Цената: няма наредба. Без min, floor, rank, интервали.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'slide-good',
    title: 'Добра хеш функция',
    content: (
      <>
        <table>
          <tbody>
            {GOOD.map(([what, why]) => (
              <tr key={what}>
                <td>
                  <b>{what}</b>
                </td>
                <td>{why}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="callout">
          Последните две са задължителни за криптографските функции (SHA-256). За хеш таблица стигат бързина и равномерност — затова там са FNV-1a и{' '}
          <code>std::hash</code>.
        </p>
      </>
    ),
  },
  {
    id: 'slide-playground',
    title: 'Една сменена буква',
    badge: 'Пробвай',
    lede: 'FNV-1a, SHA-256 и std::hash<string> сменят около половината битове. std::hash<int> е самото число — затова кодът на курса смесва битовете, преди да вземе остатъка.',
    content: <HashPlayground />,
  },
  {
    id: 'slide-chaining',
    title: 'Външно хеширане: кофи със списъци',
    badge: 'Пробвай',
    lede: 'Колизията е безобидна — списъкът расте. Удвоява при n ≥ α·m (в кода α = 10). Винаги x ∈ table[h(x)].',
    content: <HashTrace mode="chain" fixed />,
  },
  {
    id: 'slide-probing',
    title: 'Линейно пробване: всичко в таблицата',
    badge: 'Пробвай',
    lede: 'При колизия пробваме следващата клетка. Търсенето спира на първата празна. Удвоява при 50% запълване — таблицата не бива да се напълни.',
    content: <HashTrace mode="probe" fixed />,
  },
  {
    id: 'slide-delete',
    title: 'Триенето къса клъстера',
    badge: 'Пробвай',
    lede: 'Търсенето спира на първата празна клетка. Изпразним ли клетка насред клъстер, ключовете след нея се губят. Изходите: флаг deleted или повторно вмъкване (кодът на курса).',
    content: <ClusterBreak />,
  },
  {
    id: 'slide-compare',
    title: 'Двете стратегии',
    content: (
      <table>
        <thead>
          <tr>
            <th></th>
            <th>Външно хеширане</th>
            <th>Линейно пробване</th>
          </tr>
        </thead>
        <tbody>
          {STRATEGIES.map(([what, chain, probe]) => (
            <tr key={what}>
              <td>
                <b>{what}</b>
              </td>
              <td>{chain}</td>
              <td>{probe}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ),
  },
  {
    id: 'slide-cost',
    title: 'Всичко зависи от α = n / m',
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th></th>
              <th>Успешно търсене</th>
              <th>Неуспешно търсене</th>
            </tr>
          </thead>
          <tbody>
            {COST.map(([what, hit, miss]) => (
              <tr key={what}>
                <td>
                  <b>{what}</b>
                </td>
                <td>
                  <code>{hit}</code>
                </td>
                <td>
                  <code>{miss}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="callout">
          При α = ½ пробването прави 1.5 и 2.5 проби. При α = 0.9 неуспешното търсене прави 50. Удвояването държи α малко за O(1) амортизирано — като ArrayStack от
          седмица 2, но всеки ключ се хешира наново.
        </p>
      </>
    ),
  },
  {
    id: 'slide-stl',
    title: 'std::map или std::unordered_map',
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th></th>
              <th>map</th>
              <th>unordered_map</th>
            </tr>
          </thead>
          <tbody>
            {MAPS.map(([what, map, umap]) => (
              <tr key={what}>
                <td>
                  <b>{what}</b>
                </td>
                <td>{map}</td>
                <td>{umap}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="callout">
          <code>m[key]</code> <b>вмъква</b> ключа, ако го няма. За проверка — <code>find</code> или <code>count</code>.
        </p>
      </>
    ),
  },
  {
    id: 'slide-end',
    title: 'Накратко',
    content: (
      <>
        <ul>
          <li>Хеш функцията превръща ключ в индекс; добрата разпределя равномерно и смесва всички битове.</li>
          <li>Колизиите са неизбежни. Външното хеширане ги слага в списъци, вътрешното търси друга клетка.</li>
          <li>Търсенето при пробване спира на първата празна клетка — затова триенето трябва да поправя клъстера.</li>
          <li>Скоростта зависи от запълването α; удвояването го държи малко и прави put O(1) амортизирано.</li>
          <li>unordered_map за бързо търсене по ключ, map — когато трябва наредба.</li>
        </ul>
        <p className="sl-links">
          <a href={notes}>Бележките към седмица 11</a> · <a href={`${notes}#задачи`}>Задачите</a> · <a href={quiz}>Тест за самопроверка</a>
        </p>
      </>
    ),
  },
];

export default function Week11Deck({ notes, quiz }: { notes: string; quiz: string }): ReactElement {
  const slides = useMemo(() => SLIDES(notes, quiz), [notes, quiz]);
  return <Deck title="Седмица 11 · Хеш таблици" slides={slides} notes={notes} />;
}
