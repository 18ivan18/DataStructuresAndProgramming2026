#include "RedBlackTree.h"
#include <cassert>
#include <cstdlib>
#include <iostream>
#include <string>

int main()
{
    RedBlackTree<std::string, int> tree;

    tree.put("Plovdiv", 10);
    tree.put("Burgas", 5);
    tree.put("Pleven", 20);
    tree.put("Silistra", 15);
    tree.put("Stara Zagora", 25);

    assert(tree.size() == 5);
    assert(tree.isRedBlackTree());
    assert(*tree.get("Silistra") == 15);
    assert(tree.get("Ruse") == nullptr);
    assert(tree.contains("Burgas"));

    for (const std::string &key : tree.keys())
    {
        std::cout << key << " " << *tree.get(key) << std::endl;
    }

    std::cout << "height: " << tree.height() << ", size: " << tree.size() << std::endl;

    tree.remove("Pleven");
    assert(!tree.contains("Pleven"));
    assert(tree.size() == 4);
    assert(tree.isRedBlackTree());

    RedBlackTree<std::string, int> copy(tree);
    copy.put("Ruse", 30);
    assert(copy.size() == 5 && tree.size() == 4);
    assert(copy.isRedBlackTree());

    RedBlackTree<int, int> ascending;

    for (int i = 0; i < 1000; i++)
    {
        ascending.put(i, i);
        assert(ascending.isRedBlackTree());
    }

    assert(ascending.height() <= 2 * 10);
    std::cout << "1000 възходящи ключа -> височина " << ascending.height() << std::endl;

    std::srand(42);

    for (int attempt = 0; attempt < 20; attempt++)
    {
        RedBlackTree<int, int> tree;
        std::vector<int> inserted;

        for (int i = 0; i < 300; i++)
        {
            int key = std::rand() % 1000;

            if (tree.contains(key))
            {
                continue;
            }

            tree.put(key, key * 2);
            inserted.push_back(key);
            assert(tree.isRedBlackTree());
        }

        std::vector<int> sorted = inserted;
        std::sort(sorted.begin(), sorted.end());
        assert(tree.keys() == sorted);

        while (!inserted.empty())
        {
            size_t index = std::rand() % inserted.size();
            int key = inserted[index];
            inserted.erase(inserted.begin() + index);

            tree.remove(key);

            assert(!tree.contains(key));
            assert(tree.size() == (int)inserted.size());
            assert(tree.isRedBlackTree());
        }

        assert(tree.isEmpty());
    }

    std::cout << "всички проверки минават" << std::endl;
}
