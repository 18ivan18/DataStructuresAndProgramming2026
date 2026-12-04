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

// recusion
TreeNode *insertIntoBST(TreeNode *root, int val)
{
    if (!root)
    {
        return new TreeNode(val);
    }
    if (root->val > val)
    {
        root->left = insertIntoBST(root->left, val);
    }
    else
    {
        root->right = insertIntoBST(root->right, val);
    }
    return root;
}

// iteration 1
TreeNode *insertIntoBST1(TreeNode *root, int val)
{
    if (!root)
    {
        return new TreeNode(val);
    }
    TreeNode *curNode = root;
    while (true)
    {
        if (curNode->val > val)
        {
            if (!curNode->left)
            {
                curNode->left = new TreeNode(val);
                break;
            }
            curNode = curNode->left;
        }
        if (curNode->val < val)
        {
            if (!curNode->right)
            {
                curNode->right = new TreeNode(val);
                break;
            }
            curNode = curNode->right;
        }
    }
    return root;
}

// iteration 2
TreeNode *insertIntoBST2(TreeNode *root, int val)
{
    if (!root)
    {
        return new TreeNode(val);
    }
    TreeNode *curNode = root;
    TreeNode *preNode = nullptr;
    while (curNode)
    {
        preNode = curNode;
        if (curNode->val > val)
        {
            curNode = curNode->left;
        }
        else
        {
            curNode = curNode->right;
        }
    }
    if (preNode->val > val)
    {
        preNode->left = new TreeNode(val);
    }
    else
    {
        preNode->right = new TreeNode(val);
    }
    return root;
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
    return new TreeNode(4,
                        new TreeNode(2, new TreeNode(1), new TreeNode(3)),
                        new TreeNode(7));
}

int main()
{
    std::vector<int> expected = {1, 2, 3, 4, 5, 7};

    TreeNode *root = insertIntoBST(sampleTree(), 5);
    std::vector<int> values;
    inorder(root, values);
    assert(values == expected);
    freeTree(root);

    root = insertIntoBST1(sampleTree(), 5);
    values.clear();
    inorder(root, values);
    assert(values == expected);
    freeTree(root);

    root = insertIntoBST2(sampleTree(), 5);
    values.clear();
    inorder(root, values);
    assert(values == expected);
    freeTree(root);

    root = insertIntoBST(nullptr, 1);
    assert(root->val == 1 && !root->left && !root->right);
    freeTree(root);

    root = insertIntoBST1(nullptr, 1);
    assert(root->val == 1);
    freeTree(root);

    root = insertIntoBST2(nullptr, 1);
    assert(root->val == 1);
    freeTree(root);

    root = insertIntoBST2(new TreeNode(40,
                                       new TreeNode(20, new TreeNode(10), new TreeNode(30)),
                                       new TreeNode(60, new TreeNode(50), new TreeNode(70))),
                          25);
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{10, 20, 25, 30, 40, 50, 60, 70}));
    freeTree(root);
}
