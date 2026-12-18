#include <cassert>
#include <cstddef>
#include <string>
#include <utility>
#include <vector>

template <typename Key, typename Value>
class BST
{
    struct Node
    {
        Key key;
        Value value;
        Node *left;
        Node *right;
        Node *parent;

        Node(const Key &key, const Value &value, Node *parent)
            : key(key), value(value), left(nullptr), right(nullptr), parent(parent) {}
    };

public:
    class Iterator
    {
    public:
        Iterator() : owner(nullptr), node(nullptr) {}

        std::pair<const Key &, Value &> operator*() const { return {node->key, node->value}; }
        const Key &key() const { return node->key; }
        Value &value() const { return node->value; }

        Iterator &operator++()
        {
            node = BST::successor(node);
            return *this;
        }

        Iterator operator++(int)
        {
            Iterator copy(*this);
            ++(*this);
            return copy;
        }

        Iterator &operator--()
        {
            node = node == nullptr ? BST::maximum(owner->root) : BST::predecessor(node);
            return *this;
        }

        Iterator operator--(int)
        {
            Iterator copy(*this);
            --(*this);
            return copy;
        }

        bool operator==(const Iterator &other) const { return owner == other.owner && node == other.node; }
        bool operator!=(const Iterator &other) const { return !(*this == other); }

    private:
        friend class BST;

        Iterator(const BST *owner, Node *node) : owner(owner), node(node) {}

        const BST *owner;
        Node *node;
    };

    BST() : root(nullptr), count(0) {}
    BST(const BST &) = delete;
    BST &operator=(const BST &) = delete;
    ~BST() { destroy(root); }

    std::size_t size() const { return count; }
    bool empty() const { return count == 0; }

    Iterator begin() const { return Iterator(this, minimum(root)); }
    Iterator end() const { return Iterator(this, nullptr); }

    Iterator find(const Key &key) const
    {
        Node *current = root;
        while (current != nullptr && current->key != key)
        {
            current = key < current->key ? current->left : current->right;
        }
        return Iterator(this, current);
    }

    std::pair<Iterator, bool> insert(const Key &key, const Value &value)
    {
        Node *parent = nullptr;
        Node *current = root;
        while (current != nullptr)
        {
            if (key == current->key)
            {
                return {Iterator(this, current), false};
            }
            parent = current;
            current = key < current->key ? current->left : current->right;
        }

        Node *fresh = new Node(key, value, parent);
        if (parent == nullptr)
        {
            root = fresh;
        }
        else if (key < parent->key)
        {
            parent->left = fresh;
        }
        else
        {
            parent->right = fresh;
        }

        ++count;
        return {Iterator(this, fresh), true};
    }

    Iterator erase(Iterator it)
    {
        Node *target = it.node;
        Node *next = successor(target);

        if (target->left == nullptr)
        {
            transplant(target, target->right);
        }
        else if (target->right == nullptr)
        {
            transplant(target, target->left);
        }
        else
        {
            Node *heir = minimum(target->right);
            if (heir->parent != target)
            {
                transplant(heir, heir->right);
                heir->right = target->right;
                heir->right->parent = heir;
            }
            transplant(target, heir);
            heir->left = target->left;
            heir->left->parent = heir;
        }

        delete target;
        --count;
        return Iterator(this, next);
    }

    std::size_t erase(const Key &key)
    {
        Iterator it = find(key);
        if (it == end())
        {
            return 0;
        }
        erase(it);
        return 1;
    }

private:
    static Node *minimum(Node *node)
    {
        if (node == nullptr)
        {
            return nullptr;
        }
        while (node->left != nullptr)
        {
            node = node->left;
        }
        return node;
    }

    static Node *maximum(Node *node)
    {
        if (node == nullptr)
        {
            return nullptr;
        }
        while (node->right != nullptr)
        {
            node = node->right;
        }
        return node;
    }

    static Node *successor(Node *node)
    {
        if (node->right != nullptr)
        {
            return minimum(node->right);
        }
        Node *parent = node->parent;
        while (parent != nullptr && node == parent->right)
        {
            node = parent;
            parent = parent->parent;
        }
        return parent;
    }

    static Node *predecessor(Node *node)
    {
        if (node->left != nullptr)
        {
            return maximum(node->left);
        }
        Node *parent = node->parent;
        while (parent != nullptr && node == parent->left)
        {
            node = parent;
            parent = parent->parent;
        }
        return parent;
    }

    void transplant(Node *from, Node *to)
    {
        if (from->parent == nullptr)
        {
            root = to;
        }
        else if (from == from->parent->left)
        {
            from->parent->left = to;
        }
        else
        {
            from->parent->right = to;
        }

        if (to != nullptr)
        {
            to->parent = from->parent;
        }
    }

    static void destroy(Node *node)
    {
        if (node == nullptr)
        {
            return;
        }
        destroy(node->left);
        destroy(node->right);
        delete node;
    }

    Node *root;
    std::size_t count;
};

std::vector<int> forward(const BST<int, std::string> &tree)
{
    std::vector<int> keys;
    for (BST<int, std::string>::Iterator it = tree.begin(); it != tree.end(); ++it)
    {
        keys.push_back(it.key());
    }
    return keys;
}

std::vector<int> backward(const BST<int, std::string> &tree)
{
    std::vector<int> keys;
    BST<int, std::string>::Iterator it = tree.end();
    while (it != tree.begin())
    {
        --it;
        keys.push_back(it.key());
    }
    return keys;
}

void fill(BST<int, std::string> &tree, const std::vector<int> &keys)
{
    for (std::size_t i = 0; i < keys.size(); i++)
    {
        tree.insert(keys[i], "v" + std::to_string(keys[i]));
    }
}

int main()
{
    BST<int, std::string> tree;
    fill(tree, {50, 30, 70, 20, 40, 60, 80, 35, 45});

    const std::vector<int> sorted{20, 30, 35, 40, 45, 50, 60, 70, 80};
    assert(forward(tree) == sorted);

    std::vector<int> reversed(sorted.rbegin(), sorted.rend());
    assert(backward(tree) == reversed);

    BST<int, std::string>::Iterator walk = tree.begin();
    ++walk;
    ++walk;
    assert(walk.key() == 35);
    --walk;
    assert(walk.key() == 30);
    ++walk;
    assert(walk.key() == 35);

    (*walk).second = "changed";
    assert(tree.find(35).value() == "changed");
    walk.value() = "again";
    assert(tree.find(35).value() == "again");

    BST<int, std::string>::Iterator held = tree.find(40);
    tree.insert(37, "v37");
    tree.insert(90, "v90");
    assert(held.key() == 40);
    ++held;
    assert(held.key() == 45);

    held = tree.find(40);
    tree.erase(80);
    assert(held.key() == 40);
    ++held;
    assert(held.key() == 45);

    BST<int, std::string>::Iterator heir = tree.find(60);
    tree.erase(50);
    assert(heir.key() == 60);
    ++heir;
    assert(heir.key() == 70);

    assert(forward(tree) == std::vector<int>({20, 30, 35, 37, 40, 45, 60, 70, 90}));

    BST<int, std::string> evens;
    fill(evens, {8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7});
    for (BST<int, std::string>::Iterator it = evens.begin(); it != evens.end();)
    {
        if (it.key() % 2 == 0)
        {
            it = evens.erase(it);
        }
        else
        {
            ++it;
        }
    }
    assert(forward(evens) == std::vector<int>({1, 3, 5, 7}));
    assert(evens.size() == 4);

    BST<int, std::string> single;
    fill(single, {1});
    assert(forward(single) == std::vector<int>({1}));
    assert(backward(single) == std::vector<int>({1}));
    assert(single.erase(2) == 0);
    assert(single.erase(1) == 1);
    assert(single.empty());
    assert(single.begin() == single.end());

    BST<int, std::string> none;
    assert(forward(none).empty());
    assert(backward(none).empty());
    assert(none.find(1) == none.end());
}
