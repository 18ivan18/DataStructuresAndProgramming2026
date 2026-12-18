#ifndef RED_BLACK_TREE
#define RED_BLACK_TREE

#include <algorithm>
#include <vector>

template <typename Key, typename Value>
class RedBlackTree
{
private:
    static constexpr bool RED = true;
    static constexpr bool BLACK = false;

    struct Node
    {
        Key key;
        Value value;
        Node *left = nullptr, *right = nullptr;
        bool color;
        int size;

        Node(const Key &key, const Value &value, bool color, int size) : key{key}, value{value}, color{color}, size{size}
        {
        }
    };

    Node *root = nullptr;

    bool isRed(Node *x) const
    {
        if (!x)
        {
            return false;
        }
        return x->color == RED;
    }

    int size(Node *x) const
    {
        if (!x)
        {
            return 0;
        }
        return x->size;
    }

    int height(Node *x) const
    {
        if (!x)
        {
            return -1;
        }
        return 1 + std::max(height(x->left), height(x->right));
    }

    Node *rotateLeft(Node *h)
    {
        Node *x = h->right;
        h->right = x->left;
        x->left = h;
        x->color = h->color;
        h->color = RED;
        x->size = h->size;
        h->size = size(h->left) + size(h->right) + 1;
        return x;
    }

    Node *rotateRight(Node *h)
    {
        Node *x = h->left;
        h->left = x->right;
        x->right = h;
        x->color = h->color;
        h->color = RED;
        x->size = h->size;
        h->size = size(h->left) + size(h->right) + 1;
        return x;
    }

    void flipColors(Node *h)
    {
        h->color = !h->color;
        h->left->color = !h->left->color;
        h->right->color = !h->right->color;
    }

    Node *balance(Node *h)
    {
        if (isRed(h->right) && !isRed(h->left))
        {
            h = rotateLeft(h);
        }
        if (isRed(h->left) && isRed(h->left->left))
        {
            h = rotateRight(h);
        }
        if (isRed(h->left) && isRed(h->right))
        {
            flipColors(h);
        }

        h->size = size(h->left) + size(h->right) + 1;
        return h;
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
        if (x->key < key)
        {
            return get(x->right, key);
        }
        return x;
    }

    Node *put(Node *h, const Key &key, const Value &value)
    {
        if (!h)
        {
            return new Node(key, value, RED, 1);
        }

        if (key < h->key)
        {
            h->left = put(h->left, key, value);
        }
        else if (h->key < key)
        {
            h->right = put(h->right, key, value);
        }
        else
        {
            h->value = value;
        }

        if (isRed(h->right) && !isRed(h->left))
        {
            h = rotateLeft(h);
        }
        if (isRed(h->left) && isRed(h->left->left))
        {
            h = rotateRight(h);
        }
        if (isRed(h->left) && isRed(h->right))
        {
            flipColors(h);
        }

        h->size = size(h->left) + size(h->right) + 1;
        return h;
    }

    Node *moveRedLeft(Node *h)
    {
        flipColors(h);

        if (isRed(h->right->left))
        {
            h->right = rotateRight(h->right);
            h = rotateLeft(h);
            flipColors(h);
        }

        return h;
    }

    Node *moveRedRight(Node *h)
    {
        flipColors(h);

        if (isRed(h->left->left))
        {
            h = rotateRight(h);
            flipColors(h);
        }

        return h;
    }

    Node *min(Node *x) const
    {
        while (x->left)
        {
            x = x->left;
        }
        return x;
    }

    Node *removeMin(Node *h)
    {
        if (!h->left)
        {
            delete h;
            return nullptr;
        }

        if (!isRed(h->left) && !isRed(h->left->left))
        {
            h = moveRedLeft(h);
        }

        h->left = removeMin(h->left);
        return balance(h);
    }

    Node *removeMax(Node *h)
    {
        if (isRed(h->left))
        {
            h = rotateRight(h);
        }

        if (!h->right)
        {
            delete h;
            return nullptr;
        }

        if (!isRed(h->right) && !isRed(h->right->left))
        {
            h = moveRedRight(h);
        }

        h->right = removeMax(h->right);
        return balance(h);
    }

    Node *remove(Node *h, const Key &key)
    {
        if (key < h->key)
        {
            if (!isRed(h->left) && !isRed(h->left->left))
            {
                h = moveRedLeft(h);
            }
            h->left = remove(h->left, key);
        }
        else
        {
            if (isRed(h->left))
            {
                h = rotateRight(h);
            }

            if (!(h->key < key) && !(key < h->key) && !h->right)
            {
                delete h;
                return nullptr;
            }

            if (!isRed(h->right) && !isRed(h->right->left))
            {
                h = moveRedRight(h);
            }

            if (!(h->key < key) && !(key < h->key))
            {
                Node *smallest = min(h->right);
                h->key = smallest->key;
                h->value = smallest->value;
                h->right = removeMin(h->right);
            }
            else
            {
                h->right = remove(h->right, key);
            }
        }

        return balance(h);
    }

    void keysInOrder(Node *x, std::vector<Key> &keys) const
    {
        if (!x)
        {
            return;
        }

        keysInOrder(x->left, keys);
        keys.push_back(x->key);
        keysInOrder(x->right, keys);
    }

    Node *copyFrom(Node *x)
    {
        if (!x)
        {
            return nullptr;
        }

        Node *copy = new Node(x->key, x->value, x->color, x->size);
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

    bool isBST(Node *x, const Key *low, const Key *high) const
    {
        if (!x)
        {
            return true;
        }

        if (low && !(*low < x->key))
        {
            return false;
        }
        if (high && !(x->key < *high))
        {
            return false;
        }

        return isBST(x->left, low, &x->key) && isBST(x->right, &x->key, high);
    }

    bool is23(Node *x) const
    {
        if (!x)
        {
            return true;
        }

        if (isRed(x->right))
        {
            return false;
        }
        if (x != root && isRed(x) && isRed(x->left))
        {
            return false;
        }

        return is23(x->left) && is23(x->right);
    }

    bool isBalanced(Node *x, int black) const
    {
        if (!x)
        {
            return black == 0;
        }

        if (!isRed(x))
        {
            black--;
        }

        return isBalanced(x->left, black) && isBalanced(x->right, black);
    }

    bool isSizeConsistent(Node *x) const
    {
        if (!x)
        {
            return true;
        }

        if (x->size != size(x->left) + size(x->right) + 1)
        {
            return false;
        }

        return isSizeConsistent(x->left) && isSizeConsistent(x->right);
    }

public:
    RedBlackTree() = default;

    RedBlackTree(const RedBlackTree<Key, Value> &other)
    {
        root = copyFrom(other.root);
    }

    RedBlackTree<Key, Value> &operator=(const RedBlackTree<Key, Value> &other)
    {
        if (this != &other)
        {
            free(root);
            root = copyFrom(other.root);
        }

        return *this;
    }

    ~RedBlackTree()
    {
        free(root);
    }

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

    Value *get(const Key &key) const
    {
        Node *x = get(root, key);
        if (!x)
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
        root->color = BLACK;
    }

    void removeMin()
    {
        if (isEmpty())
        {
            return;
        }

        if (!isRed(root->left) && !isRed(root->right))
        {
            root->color = RED;
        }

        root = removeMin(root);

        if (!isEmpty())
        {
            root->color = BLACK;
        }
    }

    void removeMax()
    {
        if (isEmpty())
        {
            return;
        }

        if (!isRed(root->left) && !isRed(root->right))
        {
            root->color = RED;
        }

        root = removeMax(root);

        if (!isEmpty())
        {
            root->color = BLACK;
        }
    }

    void remove(const Key &key)
    {
        if (!contains(key))
        {
            return;
        }

        if (!isRed(root->left) && !isRed(root->right))
        {
            root->color = RED;
        }

        root = remove(root, key);

        if (!isEmpty())
        {
            root->color = BLACK;
        }
    }

    std::vector<Key> keys() const
    {
        std::vector<Key> result;
        keysInOrder(root, result);
        return result;
    }

    bool isRedBlackTree() const
    {
        int black = 0;

        for (Node *x = root; x; x = x->left)
        {
            if (!isRed(x))
            {
                black++;
            }
        }

        return isBST(root, nullptr, nullptr) && is23(root) && isBalanced(root, black) && isSizeConsistent(root) && !isRed(root);
    }
};

#endif
