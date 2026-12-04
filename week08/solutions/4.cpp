#include <cassert>
#include <vector>

/**
 * Definition for singly-linked list.
 */
struct ListNode
{
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};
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

TreeNode *sortedListToBST(ListNode *head)
{
    if (!head)
    {
        return nullptr;
    }
    if (!head->next)
    {
        return new TreeNode(head->val);
    }
    ListNode *slow = head, *fast = head, *temp = head;
    while (fast && fast->next)
    {
        temp = slow;
        fast = fast->next->next;
        slow = slow->next;
    }
    temp->next = nullptr;

    TreeNode *result = new TreeNode(slow->val);
    result->left = sortedListToBST(head);
    result->right = sortedListToBST(slow->next);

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

ListNode *listOf(const std::vector<int> &values, std::vector<ListNode *> &nodes)
{
    ListNode *head = nullptr;

    for (size_t i = values.size(); i > 0; i--)
    {
        head = new ListNode(values[i - 1], head);
        nodes.push_back(head);
    }

    return head;
}

void freeNodes(std::vector<ListNode *> &nodes)
{
    for (size_t i = 0; i < nodes.size(); i++)
    {
        delete nodes[i];
    }

    nodes.clear();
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

int main()
{
    std::vector<ListNode *> nodes;

    TreeNode *root = sortedListToBST(listOf({-10, -3, 0, 5, 9}, nodes));
    std::vector<int> values;
    inorder(root, values);
    assert((values == std::vector<int>{-10, -3, 0, 5, 9}));
    assert(isBalanced(root));
    freeTree(root);
    freeNodes(nodes);

    root = sortedListToBST(listOf({1}, nodes));
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{1}));
    freeTree(root);
    freeNodes(nodes);

    root = sortedListToBST(listOf({1, 2}, nodes));
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{1, 2}));
    assert(isBalanced(root));
    freeTree(root);
    freeNodes(nodes);

    root = sortedListToBST(listOf({1, 2, 3, 4, 5, 6, 7}, nodes));
    values.clear();
    inorder(root, values);
    assert((values == std::vector<int>{1, 2, 3, 4, 5, 6, 7}));
    assert(isBalanced(root));
    assert(height(root) == 3);
    freeTree(root);
    freeNodes(nodes);

    assert(sortedListToBST(nullptr) == nullptr);
}
