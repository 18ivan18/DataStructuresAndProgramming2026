import { useMemo } from 'react';
import type { ReactElement } from 'react';
import AvlTrace from './AvlTrace';
import BstTaskTrace from './BstTaskTrace';
import IteratorTrace from './IteratorTrace';
import Week09TaskTrace from './Week09TaskTrace';
import { Deck, type Slide } from './Deck';

const NEXT: [string, string, string][] = [
  ['масив, вектор', 'i + 1', 'размер и operator[]'],
  ['свързан списък', 'node->next', 'възли и указатели'],
  ['двоично дърво', 'следващият по обхождането', 'деца, стек или рекурсия'],
  ['хеш таблица', 'следващата заета кутия', 'кофи и колизии'],
];

const TYPES: [string, string][] = [
  ['value_type', 'типът при дереференциране'],
  ['difference_type', 'типът на разликата на два итератора'],
  ['pointer', 'указател към value_type'],
  ['reference', 'референция към value_type'],
];

const KINDS: [string, string, string][] = [
  ['input', '*it за четене, ++, ==', 'четене от поток'],
  ['output', '*it за писане, ++', 'писане в поток'],
  ['forward', 'многократно обхождане', 'едносвързан списък, BSTIterator'],
  ['bidirectional', '--it', 'двусвързан списък, std::map'],
  ['random access', 'it + n, it - it, it[n], <', 'вектор, масив'],
];

const INVALID: [string, string][] = [
  ['копие на контейнера', 'итераторът сочи оригинала'],
  ['деструктор на контейнера', 'виси — дереференцирането е UB'],
  ['std::vector презадели паметта', 'всички итератори са невалидни'],
  ['вмъкване в std::list или std::map', 'останалите итератори са валидни'],
];

const ROTATIONS: [string, string, string][] = [
  ['LL', 'лявото е тежко, детето е ляво-тежко или равно', 'една ротация надясно'],
  ['RR', 'дясното е тежко, детето е дясно-тежко или равно', 'една ротация наляво'],
  ['LR', 'лявото е тежко, детето е дясно-тежко', 'наляво около детето, после надясно'],
  ['RL', 'дясното е тежко, детето е ляво-тежко', 'надясно около детето, после наляво'],
];

const SLIDES = (notes: string, quiz: string): Slide[] => [
  {
    id: 'slide-cover',
    title: 'Итератори',
    cover: true,
    content: (
      <>
        <p className="sl-eyebrow">Седмица 9 · Структури от данни и програмиране</p>
        <p className="sl-lede">
          Три операции — <code>*</code>, <code>++</code> и <code>==</code> — и един цикъл работи върху всяка структура. Плюс балансирането, което пази
          височината логаритмична.
        </p>
        <p className="muted small">← → листат · F е цял екран · Esc връща към бележките</p>
      </>
    ),
  },
  {
    id: 'slide-why',
    title: 'Всяка структура искаше свой цикъл',
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th>Структура</th>
              <th>„следващ“ значи</th>
              <th>какво знае цикълът</th>
            </tr>
          </thead>
          <tbody>
            {NEXT.map(([name, next, knows]) => (
              <tr key={name}>
                <td>
                  <b>{name}</b>
                </td>
                <td>
                  <code>{next}</code>
                </td>
                <td>{knows}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="callout">
          Итераторът е най-малкият общ интерфейс: <code>*it</code>, <code>++it</code>, <code>it == other</code>. Същите три операции под други имена са{' '}
          <code>next</code>, <code>hasNext</code> и дереференциране.
        </p>
      </>
    ),
  },
  {
    id: 'slide-loops',
    title: 'Трите цикъла, един изход',
    badge: 'Пробвай',
    lede: 'Един и същ вектор, три записа. Разликата не е в резултата, а в това колко знае цикълът за структурата.',
    content: <IteratorTrace task="loops" />,
  },
  {
    id: 'slide-desugar',
    title: 'range-based for е съкратен запис',
    content: (
      <>
        <pre>{'{\n    using std::begin;\n    using std::end;\n\n    auto __end = end(v);\n\n    for (auto __loop = begin(v); __loop != __end; __loop++)\n    {\n        const int &x = *__loop;\n        // тялото\n    }\n}'}</pre>
        <ul>
          <li>
            <code>end(v)</code> се взема <b>веднъж</b>, преди цикъла.
          </li>
          <li>
            Сравнението е <code>!=</code>, не <code>&lt;</code> — стига итератор, който се сравнява само за равенство.
          </li>
          <li>
            <code>for (auto x : v)</code> копира всеки елемент; <code>const auto &amp;x</code> не копира.
          </li>
        </ul>
        <p className="muted small">
          Откъде идват <code>begin</code> и <code>end</code>: свободни функции в namespace-а на класа (чрез ADL) или методи на обекта, които{' '}
          <code>std::begin</code> извиква.
        </p>
      </>
    ),
  },
  {
    id: 'slide-concept',
    title: 'Iterator Concept: типове и изисквания',
    content: (
      <>
        <div className="sl-cols">
          <div>
            <table>
              <thead>
                <tr>
                  <th>Тип</th>
                  <th>Значение</th>
                </tr>
              </thead>
              <tbody>
                {TYPES.map(([name, meaning]) => (
                  <tr key={name}>
                    <td>
                      <code>{name}</code>
                    </td>
                    <td>{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <pre>{'class Iterator\n{\npublic:\n    using value_type = T;\n    using pointer = T *;\n    using reference = T &;\n\n    Iterator() : v(nullptr), i(0) {}\n\nprivate:\n    Vector<T> *v;\n    int i;\n};'}</pre>
            <p className="muted small">Default Constructible, Copy Constructible, Copy Assignable, Destructible, Equality Comparable.</p>
          </div>
        </div>
        <p className="callout">Указател и индекс — затова копирането е евтино, а компилаторните конструктор и деструктор вършат точната работа.</p>
      </>
    ),
  },
  {
    id: 'slide-kinds',
    title: 'Петте вида решават кои алгоритми работят',
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th>Вид</th>
              <th>Добавя</th>
              <th>В курса</th>
            </tr>
          </thead>
          <tbody>
            {KINDS.map(([name, adds, where]) => (
              <tr key={name}>
                <td>
                  <b>{name}</b>
                </td>
                <td>
                  <code>{adds}</code>
                </td>
                <td>{where}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <code>std::find</code> иска input и работи навсякъде; <code>std::sort</code> иска random access и затова не работи върху <code>std::list</code>.
        </p>
      </>
    ),
  },
  {
    id: 'slide-ops',
    title: 'Random access: всяка операция е едно събиране',
    badge: 'Пробвай',
    lede: 'Префиксно и постфиксно, it + n, it - it, it[m], сравненията. И какво става при излизане извън [begin, end].',
    content: <IteratorTrace task="ops" />,
  },
  {
    id: 'slide-invalid',
    title: 'Итераторът не притежава данните',
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th>Какво се случва</th>
              <th>Какво става с итератора</th>
            </tr>
          </thead>
          <tbody>
            {INVALID.map(([what, result]) => (
              <tr key={what}>
                <td>{what}</td>
                <td>{result}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="callout">
          <code>*v.end()</code> е undefined behavior. В този <code>Vector</code> хвърля <code>std::out_of_range</code>, защото <code>operator[]</code> проверява
          — услуга на класа, не правило.
        </p>
      </>
    ),
  },
  {
    id: 'slide-bst',
    title: 'Итератор на дърво: стек с левия ръб',
    badge: 'Пробвай',
    lede: 'begin() слага левия ръб; ++ вади върха и слага левия ръб на дясното поддърво. O(h) памет, амортизирано O(1) на елемент.',
    content: <BstTaskTrace task="iterator" />,
  },
  {
    id: 'slide-avl',
    title: 'Балансиране: ±2 се поправя с ротация',
    badge: 'Пробвай',
    lede: 'bFactor е височината на лявото минус дясното. Вмъкване прави най-много една ротация; триене може да прави по една на всяко ниво.',
    content: <AvlTrace />,
  },
  {
    id: 'slide-rotations',
    title: 'Четирите случая',
    content: (
      <>
        <table>
          <thead>
            <tr>
              <th>Случай</th>
              <th>Кога</th>
              <th>Поправка</th>
            </tr>
          </thead>
          <tbody>
            {ROTATIONS.map(([name, when, fix]) => (
              <tr key={name}>
                <td>
                  <b>{name}</b>
                </td>
                <td>{when}</td>
                <td>{fix}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          При вмъкване качването спира, щом <code>bFactor</code> стане 0 или след ротация. При триене е обратното: спира при ±1, а ротацията може да скъси
          поддървото и да наложи следваща.
        </p>
      </>
    ),
  },
  {
    id: 'slide-invert',
    title: 'Обръщане на дърво: една размяна на всеки възел',
    badge: 'Пробвай',
    lede: 'Рекурсията обръща корена последна, обхождането по нива — първо. Резултатът е същият, паметта е O(h) срещу O(w).',
    content: <Week09TaskTrace task="invert" />,
  },
  {
    id: 'slide-seq',
    title: 'Дърво от редица: средният елемент в корена',
    badge: 'Пробвай',
    lede: 'Формата зависи само от дължината. Втората част е шаблонът отдолу нагоре — всеки възел взема по-добрия път под себе си.',
    content: <Week09TaskTrace task="vector" />,
  },
  {
    id: 'slide-end',
    title: 'Накратко',
    content: (
      <>
        <ul>
          <li>Итераторът е интерфейс, не структура: три операции, които крият представянето.</li>
          <li>
            range-based for е съкратен запис — скрит итератор, <code>__end</code> взет веднъж, сравнение с <code>!=</code>.
          </li>
          <li>Iterator Concept иска и типове, не само методи; видът решава кои алгоритми работят.</li>
          <li>Итераторът сочи в чужди данни: копие, презаделяне или деструктор го обезсмислят.</li>
          <li>За вектор итераторът е индекс — O(1) за всичко; за дърво е стек с левия ръб — O(h) памет.</li>
          <li>AVL пази |bFactor| ≤ 1 с ротации по пътя нагоре: вмъкване най-много една, триене до O(log n).</li>
        </ul>
        <p className="sl-links">
          <a href={notes}>Бележките към седмица 9</a> · <a href={`${notes}#задачи`}>Задачите</a> · <a href={quiz}>Тест за самопроверка</a>
        </p>
      </>
    ),
  },
];

export default function Week09Deck({ notes, quiz }: { notes: string; quiz: string }): ReactElement {
  const slides = useMemo(() => SLIDES(notes, quiz), [notes, quiz]);
  return <Deck title="Седмица 9 · Итератори" slides={slides} notes={notes} />;
}
