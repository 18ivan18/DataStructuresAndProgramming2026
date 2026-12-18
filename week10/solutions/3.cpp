#include <cassert>
#include <vector>

struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x = 0, TreeNode *left = nullptr, TreeNode *right = nullptr) : val(x), left(left), right(right) {}
};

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

TreeNode *build(const std::vector<int> &values, int low, int high)
{
    if (low > high)
    {
        return nullptr;
    }

    int middle = low + (high - low) / 2;

    return new TreeNode(values[middle], build(values, low, middle - 1), build(values, middle + 1, high));
}

TreeNode *balanceBST(TreeNode *root)
{
    std::vector<int> values;
    inorder(root, values);

    return build(values, 0, values.size() - 1);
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

int height(TreeNode *root)
{
    if (!root)
    {
        return 0;
    }

    int left = height(root->left);
    int right = height(root->right);

    return 1 + (left > right ? left : right);
}

bool isBalanced(TreeNode *root)
{
    if (!root)
    {
        return true;
    }

    int difference = height(root->left) - height(root->right);

    if (difference > 1 || difference < -1)
    {
        return false;
    }

    return isBalanced(root->left) && isBalanced(root->right);
}

bool isBST(TreeNode *root, const int *low, const int *high)
{
    if (!root)
    {
        return true;
    }

    if (low && root->val <= *low)
    {
        return false;
    }

    if (high && root->val >= *high)
    {
        return false;
    }

    return isBST(root->left, low, &root->val) && isBST(root->right, &root->val, high);
}

TreeNode *chain(int count)
{
    TreeNode *root = nullptr;
    TreeNode *last = nullptr;

    for (int i = 1; i <= count; i++)
    {
        TreeNode *node = new TreeNode(i);

        if (!root)
        {
            root = last = node;
        }
        else
        {
            last->right = node;
            last = node;
        }
    }

    return root;
}

int main()
{
    TreeNode *degenerate = chain(4);
    TreeNode *balanced = balanceBST(degenerate);

    std::vector<int> values;
    inorder(balanced, values);

    assert((values == std::vector<int>{1, 2, 3, 4}));
    assert(isBST(balanced, nullptr, nullptr));
    assert(isBalanced(balanced));
    assert(height(balanced) == 3);

    freeTree(degenerate);
    freeTree(balanced);

    TreeNode *alreadyBalanced = new TreeNode(2, new TreeNode(1), new TreeNode(3));
    TreeNode *result = balanceBST(alreadyBalanced);

    values.clear();
    inorder(result, values);

    assert((values == std::vector<int>{1, 2, 3}));
    assert(isBalanced(result));
    assert(height(result) == 2);

    freeTree(alreadyBalanced);
    freeTree(result);

    degenerate = chain(1000);
    balanced = balanceBST(degenerate);

    assert(height(degenerate) == 1000);
    assert(height(balanced) == 10);
    assert(isBST(balanced, nullptr, nullptr));
    assert(isBalanced(balanced));
    assert(balanced->val == 500);

    freeTree(degenerate);
    freeTree(balanced);

    TreeNode *single = new TreeNode(7);
    result = balanceBST(single);

    assert(result->val == 7 && !result->left && !result->right);

    freeTree(single);
    freeTree(result);

    assert(balanceBST(nullptr) == nullptr);
}
