#include <cassert>

struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

bool validate(TreeNode *node, TreeNode *minNode, TreeNode *maxNode)
{
    if (!node)
    {
        return true;
    }

    // Check current node's value against the valid range
    if ((minNode && node->val <= minNode->val) ||
        (maxNode && node->val >= maxNode->val))
    {
        return false;
    }

    // Recursively validate left and right subtrees
    return validate(node->left, minNode, node) &&
           validate(node->right, node, maxNode);
}

bool isValidBST(TreeNode *root)
{
    return validate(root, nullptr, nullptr);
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

int main()
{
    TreeNode *root = new TreeNode(2, new TreeNode(1), new TreeNode(3));
    assert(isValidBST(root));
    freeTree(root);

    root = new TreeNode(5, new TreeNode(1), new TreeNode(4, new TreeNode(3), new TreeNode(6)));
    assert(!isValidBST(root));
    freeTree(root);

    root = new TreeNode(2, new TreeNode(2), nullptr);
    assert(!isValidBST(root));
    freeTree(root);

    root = new TreeNode(10, new TreeNode(5, new TreeNode(1), new TreeNode(12)), new TreeNode(15));
    assert(!isValidBST(root));
    freeTree(root);

    root = new TreeNode(1);
    assert(isValidBST(root));
    freeTree(root);

    assert(isValidBST(nullptr));
}
