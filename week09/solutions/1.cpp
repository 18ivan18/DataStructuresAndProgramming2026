#include <cassert>
#include <queue>
#include <vector>

struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x = 0, TreeNode *left = nullptr, TreeNode *right = nullptr) : val(x), left(left), right(right) {}
};

TreeNode *invertTree(TreeNode *root)
{
    if (!root)
    {
        return nullptr;
    }

    TreeNode *left = invertTree(root->left);
    root->left = invertTree(root->right);
    root->right = left;

    return root;
}

TreeNode *invertTreeIterative(TreeNode *root)
{
    if (!root)
    {
        return nullptr;
    }

    std::queue<TreeNode *> q;
    q.push(root);

    while (!q.empty())
    {
        TreeNode *node = q.front();
        q.pop();

        TreeNode *left = node->left;
        node->left = node->right;
        node->right = left;

        if (node->left)
        {
            q.push(node->left);
        }

        if (node->right)
        {
            q.push(node->right);
        }
    }

    return root;
}

std::vector<int> levelOrder(TreeNode *root)
{
    std::vector<int> result;

    if (!root)
    {
        return result;
    }

    std::queue<TreeNode *> q;
    q.push(root);

    while (!q.empty())
    {
        TreeNode *node = q.front();
        q.pop();

        result.push_back(node->val);

        if (node->left)
        {
            q.push(node->left);
        }

        if (node->right)
        {
            q.push(node->right);
        }
    }

    return result;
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

TreeNode *sampleTree()
{
    return new TreeNode(4,
                        new TreeNode(2, new TreeNode(1), new TreeNode(3)),
                        new TreeNode(7, new TreeNode(6), new TreeNode(9)));
}

int main()
{
    TreeNode *root = invertTree(sampleTree());
    assert((levelOrder(root) == std::vector<int>{4, 7, 2, 9, 6, 3, 1}));
    freeTree(root);

    root = invertTreeIterative(sampleTree());
    assert((levelOrder(root) == std::vector<int>{4, 7, 2, 9, 6, 3, 1}));
    freeTree(root);

    root = invertTree(new TreeNode(2, new TreeNode(1), new TreeNode(3)));
    assert((levelOrder(root) == std::vector<int>{2, 3, 1}));
    freeTree(root);

    root = invertTree(new TreeNode(1, new TreeNode(2), nullptr));
    assert((levelOrder(root) == std::vector<int>{1, 2}));
    assert(root->right->val == 2 && root->left == nullptr);
    freeTree(root);

    assert(invertTree(nullptr) == nullptr);
    assert(invertTreeIterative(nullptr) == nullptr);
}
