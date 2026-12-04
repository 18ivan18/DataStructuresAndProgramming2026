#include <cassert>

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

TreeNode *searchBST(TreeNode *root, int val)
{
    while (root && root->val != val)
    {
        root = root->val < val ? root->right : root->left;
    }
    return root;
}

TreeNode *searchBSTRec(TreeNode *root, int val)
{
    return (!root || root->val == val) ? root : root->val < val ? searchBSTRec(root->right, val)
                                                                : searchBSTRec(root->left, val);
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
    TreeNode *root = new TreeNode(4,
                                  new TreeNode(2, new TreeNode(1), new TreeNode(3)),
                                  new TreeNode(7));

    TreeNode *found = searchBST(root, 2);
    assert(found != nullptr && found->val == 2);
    assert(found->left->val == 1 && found->right->val == 3);
    assert(searchBSTRec(root, 2) == found);

    assert(searchBST(root, 5) == nullptr);
    assert(searchBSTRec(root, 5) == nullptr);

    assert(searchBST(root, 4) == root);
    assert(searchBSTRec(root, 1)->val == 1);
    assert(searchBST(root, 7)->val == 7);

    freeTree(root);

    assert(searchBST(nullptr, 1) == nullptr);
    assert(searchBSTRec(nullptr, 1) == nullptr);
}
