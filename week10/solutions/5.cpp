#include <cassert>
#include <algorithm>

struct Node
{
    int key;
    Node *left;
    Node *right;
    bool red;

    Node(int key, Node *left = nullptr, Node *right = nullptr, bool red = false) : key(key), left(left), right(right), red(red) {}
};

int height(Node *x)
{
    if (!x)
    {
        return -1;
    }

    return 1 + std::max(height(x->left), height(x->right));
}

bool isBST(Node *x, const int *low, const int *high)
{
    if (!x)
    {
        return true;
    }

    if (low && x->key <= *low)
    {
        return false;
    }

    if (high && x->key >= *high)
    {
        return false;
    }

    return isBST(x->left, low, &x->key) && isBST(x->right, &x->key, high);
}

bool isBalanced(Node *x)
{
    if (!x)
    {
        return true;
    }

    int difference = height(x->left) - height(x->right);

    if (difference > 1 || difference < -1)
    {
        return false;
    }

    return isBalanced(x->left) && isBalanced(x->right);
}

bool isAVL(Node *root)
{
    return isBST(root, nullptr, nullptr) && isBalanced(root);
}

bool isRed(Node *x)
{
    return x && x->red;
}

bool is23(Node *root, Node *x)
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

    return is23(root, x->left) && is23(root, x->right);
}

bool hasEqualBlackHeight(Node *x, int black)
{
    if (!x)
    {
        return black == 0;
    }

    if (!isRed(x))
    {
        black--;
    }

    return hasEqualBlackHeight(x->left, black) && hasEqualBlackHeight(x->right, black);
}

bool isRedBlack(Node *root)
{
    if (isRed(root))
    {
        return false;
    }

    int black = 0;

    for (Node *x = root; x; x = x->left)
    {
        if (!isRed(x))
        {
            black++;
        }
    }

    return isBST(root, nullptr, nullptr) && is23(root, root) && hasEqualBlackHeight(root, black);
}

void freeTree(Node *x)
{
    if (!x)
    {
        return;
    }

    freeTree(x->left);
    freeTree(x->right);
    delete x;
}

int main()
{
    Node *tree = new Node(2, new Node(1), new Node(3));
    assert(isAVL(tree));
    freeTree(tree);

    tree = new Node(3, new Node(2, new Node(1), nullptr), nullptr);
    assert(isBST(tree, nullptr, nullptr));
    assert(!isAVL(tree));
    freeTree(tree);

    tree = new Node(2, new Node(3), new Node(1));
    assert(isBalanced(tree));
    assert(!isAVL(tree));
    freeTree(tree);

    tree = new Node(4,
                    new Node(2, new Node(1), new Node(3)),
                    new Node(6, new Node(5), new Node(7)));
    assert(isAVL(tree));
    assert(isRedBlack(tree));
    freeTree(tree);

    tree = new Node(2, new Node(1, nullptr, nullptr, true), new Node(3));
    assert(!isRedBlack(tree));
    freeTree(tree);

    tree = new Node(2, new Node(1), new Node(3));
    assert(isRedBlack(tree));
    freeTree(tree);

    tree = new Node(2, new Node(1), new Node(3, nullptr, nullptr, true));
    assert(!isRedBlack(tree));
    freeTree(tree);

    tree = new Node(3, new Node(2, new Node(1, nullptr, nullptr, true), nullptr, true), nullptr);
    assert(!isRedBlack(tree));
    freeTree(tree);

    tree = new Node(2, new Node(1), nullptr);
    assert(!isRedBlack(tree));
    assert(isAVL(tree));
    freeTree(tree);

    tree = new Node(2, new Node(1, nullptr, nullptr, true), nullptr);
    assert(isRedBlack(tree));
    freeTree(tree);

    tree = new Node(1, nullptr, nullptr, true);
    assert(!isRedBlack(tree));
    freeTree(tree);

    assert(isAVL(nullptr));
    assert(isRedBlack(nullptr));
}
