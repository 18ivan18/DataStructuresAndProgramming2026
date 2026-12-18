#include <cassert>
#include <vector>

struct Node
{
    unsigned data;
    Node *left;
    Node *right;
    Node(unsigned data = 0, Node *left = nullptr, Node *right = nullptr) : data(data), left(left), right(right) {}
};

Node *build(const std::vector<unsigned> &v)
{
    if (v.empty())
    {
        return nullptr;
    }

    size_t middle = v.size() / 2;

    std::vector<unsigned> left(v.begin(), v.begin() + middle);
    std::vector<unsigned> right(v.begin() + middle + 1, v.end());

    return new Node(v[middle], build(left), build(right));
}

std::vector<unsigned> maxSumPath(Node *root)
{
    if (!root)
    {
        return std::vector<unsigned>();
    }

    std::vector<unsigned> left = maxSumPath(root->left);
    std::vector<unsigned> right = maxSumPath(root->right);

    unsigned leftSum = 0;
    unsigned rightSum = 0;

    for (size_t i = 0; i < left.size(); i++)
    {
        leftSum += left[i];
    }

    for (size_t i = 0; i < right.size(); i++)
    {
        rightSum += right[i];
    }

    std::vector<unsigned> best = leftSum >= rightSum ? left : right;
    best.insert(best.begin(), root->data);

    return best;
}

void freeTree(Node *root)
{
    if (!root)
    {
        return;
    }

    freeTree(root->left);
    freeTree(root->right);
    delete root;
}

std::vector<unsigned> inorder(Node *root)
{
    if (!root)
    {
        return std::vector<unsigned>();
    }

    std::vector<unsigned> result = inorder(root->left);
    result.push_back(root->data);

    std::vector<unsigned> right = inorder(root->right);
    result.insert(result.end(), right.begin(), right.end());

    return result;
}

int main()
{
    std::vector<unsigned> v = {1, 2, 3, 4, 5, 6};
    Node *root = build(v);

    assert(root->data == 4);
    assert(root->left->data == 2);
    assert(root->right->data == 6);
    assert(inorder(root) == v);
    assert((maxSumPath(root) == std::vector<unsigned>{4, 6, 5}));
    freeTree(root);

    v = {10, 1, 1, 1, 1};
    root = build(v);
    assert(root->data == 1);
    assert((maxSumPath(root) == std::vector<unsigned>{1, 1, 10}));
    freeTree(root);

    v = {7};
    root = build(v);
    assert(root->data == 7 && !root->left && !root->right);
    assert((maxSumPath(root) == std::vector<unsigned>{7}));
    freeTree(root);

    v = {1, 2};
    root = build(v);
    assert(root->data == 2);
    assert(root->left->data == 1);
    assert(root->right == nullptr);
    freeTree(root);

    assert(build({}) == nullptr);
    assert(maxSumPath(nullptr).empty());
}
