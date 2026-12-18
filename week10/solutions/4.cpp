#include "AVL/AVLTree.h"
#include <cassert>
#include <string>

int main()
{
    AVLTree<int, std::string> tree;

    for (int key = 10; key <= 100; key += 10)
    {
        tree.put(key, "value" + std::to_string(key));
    }

    assert(tree.size() == 10);

    assert(*tree.select(0) == 10);
    assert(*tree.select(4) == 50);
    assert(*tree.select(9) == 100);
    assert(tree.select(10) == nullptr);
    assert(tree.select(-1) == nullptr);

    assert(tree.rank(10) == 0);
    assert(tree.rank(50) == 4);
    assert(tree.rank(100) == 9);
    assert(tree.rank(55) == 5);
    assert(tree.rank(5) == 0);
    assert(tree.rank(1000) == 10);

    for (int k = 0; k < tree.size(); k++)
    {
        assert(tree.rank(*tree.select(k)) == k);
    }

    assert(*tree.floor(50) == 50);
    assert(*tree.floor(55) == 50);
    assert(*tree.floor(100) == 100);
    assert(*tree.floor(1000) == 100);
    assert(tree.floor(5) == nullptr);

    assert(*tree.ceiling(50) == 50);
    assert(*tree.ceiling(45) == 50);
    assert(*tree.ceiling(5) == 10);
    assert(*tree.ceiling(10) == 10);
    assert(tree.ceiling(101) == nullptr);

    std::vector<int> range = tree.keys(35, 75);
    assert((range == std::vector<int>{40, 50, 60, 70}));
    assert(tree.count(35, 75) == 4);

    range = tree.keys(40, 70);
    assert((range == std::vector<int>{40, 50, 60, 70}));
    assert(tree.count(40, 70) == 4);

    range = tree.keys(10, 100);
    assert((int)range.size() == tree.size());
    assert(tree.count(10, 100) == 10);

    assert(tree.keys(41, 49).empty());
    assert(tree.count(41, 49) == 0);

    assert(tree.keys(75, 35).empty());
    assert(tree.count(75, 35) == 0);

    AVLTree<int, std::string> copy(tree);
    copy.remove(50);

    assert(copy.size() == 9 && tree.size() == 10);
    assert(*copy.select(4) == 60);
    assert(*tree.select(4) == 50);

    AVLTree<int, std::string> empty;
    assert(empty.select(0) == nullptr);
    assert(empty.rank(1) == 0);
    assert(empty.floor(1) == nullptr);
    assert(empty.ceiling(1) == nullptr);
    assert(empty.keys(1, 10).empty());
    assert(empty.count(1, 10) == 0);
}
