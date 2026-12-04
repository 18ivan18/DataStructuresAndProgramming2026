#include <cassert>
#include <vector>

//   Definition for a binary tree node.
struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right = nullptr) : val(x), left(left), right(right) {}
};

void inorder(TreeNode *root, std::vector<int> &arr)
{
    if (!root)
    {
        return;
    }
    inorder(root->left, arr);
    arr.push_back(root->val);
    inorder(root->right, arr);
}

int kthSmallest(TreeNode *root, int k)
{
    std::vector<int> nums;
    inorder(root, nums);
    return nums.at(k - 1);
}

int kthBiggest(TreeNode *root, int k)
{
    std::vector<int> nums;
    inorder(root, nums);
    return nums.at(nums.size() - k);
}

#include <stack>

int kthSmallestStack(TreeNode *root, int k)
{
    std::stack<TreeNode *> stack;

    // O(n)
    while (true)
    {
        while (root)
        {
            stack.push(root);
            root = root->left;
        }
        root = stack.top();
        stack.pop();
        if (--k == 0)
        {
            return root->val;
        }
        root = root->right;
    }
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
    TreeNode *root = new TreeNode(3, new TreeNode(1, nullptr, new TreeNode(2)), new TreeNode(4));

    assert(kthSmallest(root, 1) == 1);
    assert(kthSmallestStack(root, 1) == 1);
    assert(kthSmallest(root, 4) == 4);
    assert(kthSmallestStack(root, 4) == 4);
    assert(kthBiggest(root, 1) == 4);
    freeTree(root);

    root = new TreeNode(5,
                        new TreeNode(3, new TreeNode(2, new TreeNode(1), nullptr), new TreeNode(4)),
                        new TreeNode(6));

    assert(kthSmallest(root, 3) == 3);
    assert(kthSmallestStack(root, 3) == 3);
    assert(kthSmallest(root, 6) == 6);
    assert(kthBiggest(root, 2) == 5);
    freeTree(root);
}
