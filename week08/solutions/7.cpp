#include <cassert>
#include <vector>

/**
 * Definition for a binary tree node.
 */
struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

TreeNode *deleteMin(TreeNode *x)
{
    if (x->left == nullptr)
    {
        return x->right;
    }
    x->left = deleteMin(x->left);
    return x;
}
TreeNode *min(TreeNode *x)
{
    if (x->left == nullptr)
    {
        return x;
    }
    return min(x->left);
}
TreeNode *deleteNode(TreeNode *x, int key)
{
    if (!x)
    {
        return nullptr;
    }
    if (x->val == key)
    {
        auto toDelete = x;
        if (!x->left)
        {
            auto toReturn = x->right;
            delete toDelete;
            return toReturn;
        }
        if (!x->right)
        {
            auto toReturn = x->left;
            delete toDelete;
            return toReturn;
        }
        TreeNode *t = x;
        x = min(t->right);
        x->right = deleteMin(t->right);
        x->left = t->left;
        delete toDelete;
    }
    else if (x->val < key)
    {
        x->right = deleteNode(x->right, key);
    }
    else if (x->val > key)
    {
        x->left = deleteNode(x->left, key);
    }
    return x;
}

void freeTree(TreeNode *root)
{
    if (!root)
    {
        return;
    }

    freeTree(root->left);
    freeTree(root->right);
    delete root;
}

void inorder(TreeNode *root, std::vector<int> &values)
{
    if (!root)
    {
        return;
    }

    inorder(root->left, values);
    values.push_back(root->val);
    inorder(root->right, values);
}

TreeNode *sampleTree()
{
    return new TreeNode(5,
                        new TreeNode(3, new TreeNode(2), new TreeNode(4)),
                        new TreeNode(6, nullptr, new TreeNode(7)));
}

int main()
{
    TreeNode *root = deleteNode(sampleTree(), 3);
    std::vector<int> values;
    inorder(root, values);
    assert((values == std::vector<int>{2, 4, 5, 6, 7}));
    freeTree(root);

    root = deleteNode(sampleTree(), 2);
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{3, 4, 5, 6, 7}));
    freeTree(root);

    root = deleteNode(sampleTree(), 6);
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{2, 3, 4, 5, 7}));
    freeTree(root);

    root = deleteNode(sampleTree(), 5);
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{2, 3, 4, 6, 7}));
    assert(root->val == 6);
    freeTree(root);

    root = deleteNode(sampleTree(), 0);
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{2, 3, 4, 5, 6, 7}));
    freeTree(root);

    root = deleteNode(new TreeNode(1), 1);
    assert(root == nullptr);

    assert(deleteNode(nullptr, 0) == nullptr);
}
