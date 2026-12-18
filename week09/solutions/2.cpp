#include <cassert>
#include <stack>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

template <typename Key, typename Value>
class BST
{
private:
    struct Node
    {
        Key key;
        Value value;
        Node *left;
        Node *right;

        Node(const Key &key, const Value &value) : key(key), value(value), left(nullptr), right(nullptr)
        {
        }
    };

    Node *root;
    int n;

public:
    class Iterator
    {
    private:
        friend class BST<Key, Value>;

        std::stack<Node *> path;

        void pushLeft(Node *node)
        {
            while (node)
            {
                path.push(node);
                node = node->left;
            }
        }

    public:
        Iterator() = default;

        Iterator(Node *root)
        {
            pushLeft(root);
        }

        const std::pair<const Key &, Value &> operator*() const
        {
            Node *node = path.top();

            return std::pair<const Key &, Value &>(node->key, node->value);
        }

        Iterator &operator++()
        {
            Node *node = path.top();
            path.pop();
            pushLeft(node->right);

            return *this;
        }

        Iterator operator++(int)
        {
            Iterator result(*this);
            ++(*this);

            return result;
        }

        bool operator==(const Iterator &other) const
        {
            if (path.empty() || other.path.empty())
            {
                return path.empty() && other.path.empty();
            }

            return path.top() == other.path.top();
        }

        bool operator!=(const Iterator &other) const
        {
            return !(*this == other);
        }
    };

    BST();
    BST(const BST<Key, Value> &other);
    BST<Key, Value> &operator=(const BST<Key, Value> &other);
    ~BST();

private:
    void copyFrom(Node *node);
    void free(Node *node);
    Node *find(const Key &key) const;

public:
    void put(const Key &key, const Value &value);
    bool contains(const Key &key) const;
    Iterator get(const Key &key) const;
    int size() const;

    Iterator begin() const;
    Iterator end() const;
};

template <typename Key, typename Value>
BST<Key, Value>::BST() : root(nullptr), n(0)
{
}

template <typename Key, typename Value>
BST<Key, Value>::BST(const BST<Key, Value> &other) : root(nullptr), n(0)
{
    copyFrom(other.root);
}

template <typename Key, typename Value>
BST<Key, Value> &BST<Key, Value>::operator=(const BST<Key, Value> &other)
{
    if (this != &other)
    {
        free(root);
        root = nullptr;
        n = 0;
        copyFrom(other.root);
    }

    return *this;
}

template <typename Key, typename Value>
BST<Key, Value>::~BST()
{
    free(root);
}

template <typename Key, typename Value>
void BST<Key, Value>::copyFrom(Node *node)
{
    if (!node)
    {
        return;
    }

    put(node->key, node->value);
    copyFrom(node->left);
    copyFrom(node->right);
}

template <typename Key, typename Value>
void BST<Key, Value>::free(Node *node)
{
    if (!node)
    {
        return;
    }

    free(node->left);
    free(node->right);
    delete node;
}

template <typename Key, typename Value>
typename BST<Key, Value>::Node *BST<Key, Value>::find(const Key &key) const
{
    Node *current = root;

    while (current)
    {
        if (key < current->key)
        {
            current = current->left;
        }
        else if (current->key < key)
        {
            current = current->right;
        }
        else
        {
            return current;
        }
    }

    return nullptr;
}

template <typename Key, typename Value>
void BST<Key, Value>::put(const Key &key, const Value &value)
{
    Node *current = root;
    Node *parent = nullptr;

    while (current)
    {
        parent = current;

        if (key < current->key)
        {
            current = current->left;
        }
        else if (current->key < key)
        {
            current = current->right;
        }
        else
        {
            current->value = value;
            return;
        }
    }

    Node *node = new Node(key, value);
    n++;

    if (!parent)
    {
        root = node;
    }
    else if (key < parent->key)
    {
        parent->left = node;
    }
    else
    {
        parent->right = node;
    }
}

template <typename Key, typename Value>
bool BST<Key, Value>::contains(const Key &key) const
{
    return find(key) != nullptr;
}

template <typename Key, typename Value>
typename BST<Key, Value>::Iterator BST<Key, Value>::get(const Key &key) const
{
    Iterator result;
    Node *current = root;

    while (current)
    {
        if (key < current->key)
        {
            result.path.push(current);
            current = current->left;
        }
        else if (current->key < key)
        {
            current = current->right;
        }
        else
        {
            result.path.push(current);
            return result;
        }
    }

    return end();
}

template <typename Key, typename Value>
int BST<Key, Value>::size() const
{
    return n;
}

template <typename Key, typename Value>
typename BST<Key, Value>::Iterator BST<Key, Value>::begin() const
{
    return Iterator(root);
}

template <typename Key, typename Value>
typename BST<Key, Value>::Iterator BST<Key, Value>::end() const
{
    return Iterator();
}

int main()
{
    BST<int, std::string> tree;

    tree.put(10, "Plovdiv");
    tree.put(5, "Burgas");
    tree.put(20, "Pleven");
    tree.put(15, "Silistra");
    tree.put(25, "Stara Zagora");

    std::vector<int> keys;
    std::vector<std::string> values;

    for (BST<int, std::string>::Iterator it = tree.begin(); it != tree.end(); ++it)
    {
        keys.push_back((*it).first);
        values.push_back((*it).second);
    }

    assert((keys == std::vector<int>{5, 10, 15, 20, 25}));
    assert(values[0] == "Burgas");
    assert(values[4] == "Stara Zagora");
    assert(tree.size() == 5);

    keys.clear();

    for (const std::pair<const int &, std::string &> &pair : tree)
    {
        keys.push_back(pair.first);
    }

    assert((keys == std::vector<int>{5, 10, 15, 20, 25}));

    BST<int, std::string>::Iterator found = tree.get(15);
    assert(found != tree.end());
    assert((*found).first == 15);
    assert((*found).second == "Silistra");

    ++found;
    assert((*found).first == 20);

    assert(tree.get(11) == tree.end());
    assert(tree.contains(25));
    assert(!tree.contains(11));

    BST<int, std::string> copy(tree);
    copy.put(30, "Ruse");
    assert(copy.size() == 6 && tree.size() == 5);

    keys.clear();

    for (BST<int, std::string>::Iterator it = copy.begin(); it != copy.end(); ++it)
    {
        keys.push_back((*it).first);
    }

    assert((keys == std::vector<int>{5, 10, 15, 20, 25, 30}));

    BST<int, std::string> empty;
    assert(empty.begin() == empty.end());
    assert(empty.get(1) == empty.end());
}
