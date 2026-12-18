#ifndef AVL_TREE
#define AVL_TREE

#include <vector>

template <typename Key, typename Value>
class AVLTree
{
private:
    struct Node
    {
        Key key;
        Value value;
        int size, height;
        Node *left = nullptr, *right = nullptr;

        Node(const Key &key, const Value &value, int size, int height) : key{key}, value{value}, size{size}, height{height}
        {
        }
    };

    Node *root = nullptr;

    int height(Node *x) const
    {
        if (!x)
        {
            return -1;
        }
        return x->height;
    }

    int size(Node *x) const
    {
        if (!x)
        {
            return 0;
        }
        return x->size;
    }

    Node *get(Node *x, const Key &key) const
    {
        if (!x)
        {
            return nullptr;
        }

        if (key < x->key)
        {
            return get(x->left, key);
        }

        if (key > x->key)
        {
            return get(x->right, key);
        }
        return x;
    }

    Node *put(Node *x, const Key &key, const Value &value)
    {
        if (x == nullptr)
        {
            return new Node(key, value, 1, 0);
        }
        if (key < x->key)
        {
            x->left = put(x->left, key, value);
        }
        else if (key > x->key)
        {
            x->right = put(x->right, key, value);
        }
        else
        {
            x->value = value;
            return x;
        }
        x->size = 1 + size(x->left) + size(x->right);
        x->height = 1 + std::max(height(x->left), height(x->right));
        return balance(x);
    }

    Node *balance(Node *x)
    {
        if (balanceFactor(x) < -1)
        {
            if (balanceFactor(x->right) > 0)
            {
                x->right = rotateRight(x->right);
            }
            x = rotateLeft(x);
        }
        else if (balanceFactor(x) > 1)
        {
            if (balanceFactor(x->left) < 0)
            {
                x->left = rotateLeft(x->left);
            }
            x = rotateRight(x);
        }
        return x;
    }

    int balanceFactor(Node *x)
    {
        return height(x->left) - height(x->right);
    }

    Node *rotateRight(Node *x)
    {
        Node *y = x->left;
        x->left = y->right;
        y->right = x;
        y->size = x->size;
        x->size = 1 + size(x->left) + size(x->right);
        x->height = 1 + std::max(height(x->left), height(x->right));
        y->height = 1 + std::max(height(y->left), height(y->right));
        return y;
    }

    Node *rotateLeft(Node *x)
    {
        Node *y = x->right;
        x->right = y->left;
        y->left = x;
        y->size = x->size;
        x->size = 1 + size(x->left) + size(x->right);
        x->height = 1 + std::max(height(x->left), height(x->right));
        y->height = 1 + std::max(height(y->left), height(y->right));
        return y;
    }

    Node *remove(Node *x, const Key &key)
    {
        if (x == nullptr)
        {
            return nullptr;
        }
        if (x->key < key)
        {
            x->right = remove(x->right, key);
        }
        else if (x->key > key)
        {
            x->left = remove(x->left, key);
        }
        else
        {
            if (x->left == nullptr)
            {
                Node *rightValue = x->right;
                delete x;
                return rightValue;
            }
            else if (x->right == nullptr)
            {
                Node *leftValue = x->left;
                delete x;
                return leftValue;
            }
            else
            {
                Node *successor = min(x->right);
                x->key = successor->key;
                x->value = successor->value;
                x->right = deleteMin(x->right);
            }
        }
        x->size = 1 + size(x->left) + size(x->right);
        x->height = 1 + std::max(height(x->left), height(x->right));
        return balance(x);
    }
    Node *deleteMin(Node *x)
    {
        if (x->left == nullptr)
        {
            Node *rightValue = x->right;
            delete x;
            return rightValue;
        }
        x->left = deleteMin(x->left);
        x->size = 1 + size(x->left) + size(x->right);
        x->height = 1 + std::max(height(x->left), height(x->right));
        return balance(x);
    }

    Node *min(Node *x)
    {
        if (x->left == nullptr)
        {
            return x;
        }
        return min(x->left);
    }

    Node *select(Node *x, int k) const
    {
        if (!x)
        {
            return nullptr;
        }

        int leftSize = size(x->left);

        if (k < leftSize)
        {
            return select(x->left, k);
        }
        if (k > leftSize)
        {
            return select(x->right, k - leftSize - 1);
        }
        return x;
    }

    int rank(Node *x, const Key &key) const
    {
        if (!x)
        {
            return 0;
        }

        if (key < x->key)
        {
            return rank(x->left, key);
        }
        if (x->key < key)
        {
            return 1 + size(x->left) + rank(x->right, key);
        }
        return size(x->left);
    }

    Node *floor(Node *x, const Key &key) const
    {
        if (!x)
        {
            return nullptr;
        }

        if (key < x->key)
        {
            return floor(x->left, key);
        }
        if (x->key < key)
        {
            Node *candidate = floor(x->right, key);
            return candidate ? candidate : x;
        }
        return x;
    }

    Node *ceiling(Node *x, const Key &key) const
    {
        if (!x)
        {
            return nullptr;
        }

        if (x->key < key)
        {
            return ceiling(x->right, key);
        }
        if (key < x->key)
        {
            Node *candidate = ceiling(x->left, key);
            return candidate ? candidate : x;
        }
        return x;
    }

    void keysInRange(Node *x, const Key &low, const Key &high, std::vector<Key> &queue) const
    {
        if (!x)
        {
            return;
        }

        if (low < x->key)
        {
            keysInRange(x->left, low, high, queue);
        }
        if (!(x->key < low) && !(high < x->key))
        {
            queue.push_back(x->key);
        }
        if (x->key < high)
        {
            keysInRange(x->right, low, high, queue);
        }
    }

    Node *copyFrom(Node *x) const
    {
        if (!x)
        {
            return nullptr;
        }

        Node *copy = new Node(x->key, x->value, x->size, x->height);
        copy->left = copyFrom(x->left);
        copy->right = copyFrom(x->right);
        return copy;
    }

    void free(Node *x)
    {
        if (!x)
        {
            return;
        }

        free(x->left);
        free(x->right);
        delete x;
    }

    void keysInOrder(Node *x, std::vector<Key> &queue) const
    {
        if (x == nullptr)
        {
            return;
        }
        keysInOrder(x->left, queue);
        queue.push_back(x->key);
        keysInOrder(x->right, queue);
    }

    std::vector<Key> keysInOrder() const
    {
        std::vector<Key> queue;
        keysInOrder(root, queue);
        return queue;
    }

public:
    int height() const
    {
        return height(root);
    }

    int size() const
    {
        return size(root);
    }

    bool isEmpty() const
    {
        return root == nullptr;
    }

    // TODO: use iterators here
    Value *get(const Key &key) const
    {
        Node *x = get(root, key);
        if (x == nullptr)
        {
            return nullptr;
        }
        return &x->value;
    }

    bool contains(const Key &key) const
    {
        return get(key) != nullptr;
    }

    void put(const Key &key, const Value &value)
    {
        root = put(root, key, value);
    }

    void remove(const Key &key)
    {
        if (!contains(key))
        {
            return;
        }
        root = remove(root, key);
    }

    std::vector<Key> keys() const
    {
        return keysInOrder();
    }

    const Key *select(int k) const
    {
        if (k < 0 || k >= size())
        {
            return nullptr;
        }

        return &select(root, k)->key;
    }

    int rank(const Key &key) const
    {
        return rank(root, key);
    }

    const Key *floor(const Key &key) const
    {
        Node *x = floor(root, key);

        if (!x)
        {
            return nullptr;
        }
        return &x->key;
    }

    const Key *ceiling(const Key &key) const
    {
        Node *x = ceiling(root, key);

        if (!x)
        {
            return nullptr;
        }
        return &x->key;
    }

    std::vector<Key> keys(const Key &low, const Key &high) const
    {
        std::vector<Key> queue;

        if (high < low)
        {
            return queue;
        }

        keysInRange(root, low, high, queue);
        return queue;
    }

    int count(const Key &low, const Key &high) const
    {
        if (high < low)
        {
            return 0;
        }

        return rank(high) - rank(low) + (contains(high) ? 1 : 0);
    }

    AVLTree() = default;

    AVLTree(const AVLTree<Key, Value> &other)
    {
        root = copyFrom(other.root);
    }

    AVLTree<Key, Value> &operator=(const AVLTree<Key, Value> &other)
    {
        if (this != &other)
        {
            free(root);
            root = copyFrom(other.root);
        }

        return *this;
    }

    ~AVLTree()
    {
        free(root);
    }

};

#endif