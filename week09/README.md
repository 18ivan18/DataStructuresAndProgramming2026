<div align="center">

# Седмица 9 — Итератори

**Итератори · range-based for · Iterator Concept**

[![C++](https://img.shields.io/badge/C%2B%2B-17%2B-00599C?logo=cplusplus&logoColor=white)](https://en.cppreference.com/)
[![Тема](https://img.shields.io/badge/тема-итератори-blue)](#)
[![Задачи](https://img.shields.io/badge/задачи-5-success)](#задачи)

</div>

---

### Как да компилирам примера?

```bash
g++ -std=c++17 -Wall -Wextra implementation/Vector/main.cpp -o vector && ./vector
```

---

## Какво е итератор?

- По определение итераторът е шаблон за дизайн (design pattern) от групата на поведенческите. Целта му е да предостави последователен достъп до елементите на дадена структура от данни, без да ни интересува вътрешното ѝ представяне.
- Може да се реализира по няколко начина, като за най-добър подход се приема дефинирането на нов клас итератор за дадената структура.
- Операциите, които трябва да поддържа един итератор, са: `++`, дереференциране `*` и сравнение с `==`.
- Еквивалент на тези операции са `next`, `hasNext` и дереференциране `*`.
- Всяка структура, която поддържа тези операции, технически може да се използва като итератор.

## The range-based for loop

Работи, използвайки функциите `begin()` и `end()`. Ако за даден клас `X` имаме дефинирани функциите `begin(X&)` и `end(X&)`, range-based for ще работи правилно. По подразбиране се използват `std::begin()` и `std::end()`.

```cpp
#include <iostream>

namespace Y
{
    class X
    {
    public:
        char data[14] = "This is text";
    };

    char *begin(X &obj)
    {
        return obj.data;
    }

    char *end(X &obj)
    {
        return obj.data + 10;
    }
}

int main()
{
    Y::X x;
    for (const char &a : x)
    {
        std::cout << a;
    }
}
```

Какво става, когато нямаме написани функции `begin()` и `end()`? Тогава `std::begin()` ще извика метода `begin` на класа, аналогично и за `end`.

```cpp
#include <iostream>

namespace Y
{
    class X
    {
        char data[14] = "This is text";

    public:
        char *begin()
        {
            return data;
        }

        char *end()
        {
            return data + 10;
        }
    };
}

int main()
{
    Y::X x;
    for (const char &a : x)
    {
        std::cout << a;
    }
}
```

### Как да си представяме range-based for

```text
for (<Type> <Var> : <Obj>)
{
    <CODE>
}
```

Това е просто съкратен запис за:

```cpp
{
    using std::begin;
    using std::end;

    <Iter> __end = end(<Obj>);

    for (<Iter> __loop = begin(<Obj>); __loop != __end; __loop++)
    {
        <Type> <Var> = *__loop;
        <CODE>
    }
}
```

`<Iter>` е типът на итератора на `<Obj>` — за `Vector<int>` това е `Vector<int>::Iterator`.

## Имплементация на итератори

В C++ има пет вида итератори, като имплементацията им се базира на т.нар. Iterator Concept. Тъй като в примера разглеждаме вектор, ще се спрем на Random Access Iterator Concept — [документация](https://en.cppreference.com/w/cpp/named_req/RandomAccessIterator).

Забелязваме, че трябва не само да имаме имплементирани конкретни методи, но и конкретни типове.

### Типове

| Тип               | Значение                                                                        |
| :---------------- | :------------------------------------------------------------------------------ |
| `value_type`      | полученият тип, когато итераторът се дереференцира                              |
| `difference_type` | полученият тип, когато извадим два итератора                                    |
| `pointer`         | указател към `value_type`                                                       |
| `reference`       | тип, който може да се използва като референция към стойност от тип `value_type` |

Което ни дава следното:

```cpp
template <typename T>
class Vector
{
    class Iterator
    {
        using value_type = T;
        using difference_type = std::ptrdiff_t;
        using pointer = T *;
        using reference = T &;
    };
    // ...
};
```

### Изисквания за итератор

Основните са Default Constructible, Copy Constructible, Copy Assignable, Destructible, Equality Comparable, а обектите, получени чрез дереференциране, трябва да могат да се променят.

```cpp
class Iterator
{
public:
    using value_type = T;
    using pointer = T *;
    using reference = T &;
    using difference_type = std::ptrdiff_t;

    Iterator() : v(nullptr), i(0) {}
    Iterator(Vector<T> *v, int i) : v(v), i(i) {}
    // Default Copy/Move Are Fine.
    // Default Destructor fine.

    reference operator*() { return (*v)[i]; }
    const T &operator*() const { return (*v)[i]; }
    pointer operator->() { return &((*v)[i]); }
    const T *operator->() const { return &((*v)[i]); }
    reference operator[](int m) { return (*v)[i + m]; }
    const T &operator[](int m) const { return (*v)[i + m]; }

    Iterator &operator++() { ++i; return *this; }
    Iterator &operator--() { --i; return *this; }
    Iterator operator++(int) { Iterator r(*this); ++i; return r; }
    Iterator operator--(int) { Iterator r(*this); --i; return r; }

    Iterator &operator+=(int n) { i += n; return *this; }
    Iterator &operator-=(int n) { i -= n; return *this; }

    Iterator operator+(int n) const { Iterator r(*this); return r += n; }
    Iterator operator-(int n) const { Iterator r(*this); return r -= n; }

    difference_type operator-(Iterator const &r) const { return i - r.i; }

    // Note: comparing iterator from different containers
    //       is undefined behavior so we don't need to check
    //       if they are the same container.
    bool operator<(Iterator const &r) const { return i < r.i; }
    bool operator<=(Iterator const &r) const { return i <= r.i; }
    bool operator>(Iterator const &r) const { return i > r.i; }
    bool operator>=(Iterator const &r) const { return i >= r.i; }
    bool operator!=(const Iterator &r) const { return i != r.i; }
    bool operator==(const Iterator &r) const { return i == r.i; }

private:
    Vector<T> *v;
    int i;
};
```

Пълен пример с трите начина за обхождане: [`Vector.h`](./implementation/Vector/Vector.h)

---

# Задачи

### Задача 1. Обръщане на двоично дърво

По даден корен на двоично дърво обърнете дървото и върнете корена.

![Обръщане на дърво](https://assets.leetcode.com/uploads/2021/03/14/invert1-tree.jpg)

```text
Input:  root = [4,2,7,1,3,6,9]    Output: [4,7,2,9,6,3,1]
Input:  root = [2,1,3]            Output: [2,3,1]
Input:  root = []                 Output: []
```

**Ограничения:**

- Броят на възлите е в диапазона [0, 100].
- -100 <= Node.val <= 100

### Задача 2. Итератор за класа BST

Допълнете класа `BST` от седмица 8 с итератор. За целта имплементирайте методите:

- `begin()` — връща итератор към началото на дървото.
- `end()` — връща итератор към края на дървото.

Променете метода `get` така, че да връща итератор.

### Задача 3. Двупосочен итератор, който преживява промяна

Итераторът от задача 2 пази стек с левия ръб. Затова върви само напред, заема O(h) памет и става невалиден при всяка промяна на дървото: изтритият възел е освободен, а указателят към него още стои в стека.

Допълнете `Node` с указател `parent` и напишете итератор, който:

- върви и напред (`++`), и назад (`--`), включително `--end()`;
- дава достъп за писане до стойността, но не и до ключа: `operator*` връща `std::pair<const Key &, Value &>`;
- остава валиден, когато в дървото се вмъква, и когато се трие друг възел.

Добавете и `Iterator erase(Iterator it)`, която връща итератор към следващия елемент, за да работи `it = tree.erase(it)` в цикъл.

**Ограничения:** итераторът да заема O(1) памет, без стек и без копие на обхождането.

**Упътване:** наследникът на възел с дясно дете е най-левият възел на дясното поддърво; без дясно дете се качваме нагоре, докато сме дясно дете. `predecessor` е огледалото. При триене на възел с две деца презакачете самия наследник вместо да презаписвате ключа — иначе итератор към наследника изведнъж сочи възел с друг ключ.

---

# Задачи от минали години

### Задача 4. Дърво от вектор

Даден е вектор `v` от цели числа. Казваме, че двоичното дърво с положителни числа по върховете `t` представя `v` при следните условия:

- `v` е празният вектор и `t` е празното дърво; или
- ако `v = v[0], ..., v[k-1]`, а `m = ⌊k / 2⌋` (долна цяла част), то коренът на `t` съдържа числото `v[m]`, лявото поддърво на `t` представя вектора `v[0], ..., v[m-1]`, а дясното поддърво на `t` представя вектора `v[m+1], ..., v[k-1]`.

Забележка: ако `k = 2`, десния подвектор считаме за празен.

- Да се реализира функция, която построява дърво, представящо вектора `v`, и връща указател към корена му.
- Да се реализира функция, която връща вектор, съставен от възлите по път в дървото от корен до листо, в който сумата на елементите е максимална.

Упътване: ако `v` е вектор, то с конструктора `std::vector<unsigned> L(v.begin(), v.begin() + count)` ще получите първите `count` елемента на `v`, а с `std::vector<unsigned> R(v.begin() + start, v.end())` — суфикса на `v`, започващ от елемента с индекс `start`.

```cpp
std::vector<unsigned> v{1, 2, 3, 4, 5, 6},
                      L(v.begin(), v.begin() + 3),
                      R(v.begin() + 4, v.end());
```

Тогава `L` е векторът `1, 2, 3`, а `R` е векторът `5, 6`.

### Задача 5. Дърво от низ

Даден е символен низ `s`. Казваме, че двоичното дърво със символи по върховете `t` представя `s` при следните условия:

- `s` е празният низ и `t` е празното дърво; или
- ако `s = s[0]...s[k-1]`, а `m = ⌊k / 2⌋` (долна цяла част), то коренът на `t` съдържа символа `s[m]`, лявото поддърво на `t` представя низа `s[0]...s[m-1]`, а дясното поддърво на `t` представя низа `s[m+1]...s[k-1]`.

Забележка: ако `k = 2`, десния низ считаме за празен.

- Да се реализира функция, която построява дърво, представящо низа `s`, и връща указател към корена му.
- Да се реализира функция, която връща низ, съставен от възлите по път в дървото от корен до листо, в който броят на срещанията на символа `c` е максимален.

Упътване: можете да ползвате метода `std::string::substr(pos, count)`, който връща подниз, започващ със символа с индекс `pos` и с `count` на брой елемента. Ако пропуснете параметъра `count`, ще получите суфикса от позиция `pos` до края на низа.

```cpp
std::string("abcde").substr(1, 3);  // "bcd"
std::string("abcde").substr(3);     // "de"
```
