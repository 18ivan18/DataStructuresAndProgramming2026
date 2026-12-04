#include <algorithm>
#include <cassert>
#include <sstream>
#include <string>
#include <vector>

/**
 * Definition for a binary tree node.
 */
struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

std::string serialize(TreeNode *r)
{
    if (!r)
    {
        return "";
    }
    return std::to_string(r->val) + " " + serialize(r->left) + serialize(r->right);
}

// s: preorder start; e: preorder end
TreeNode *buildTree(std::vector<int>::iterator s, std::vector<int>::iterator e)
{
    if (s == e)
    {
        return nullptr;
    }
    auto i = std::upper_bound(s + 1, e, *s);
    auto r = new TreeNode(*s);
    r->left = buildTree(s + 1, i);
    r->right = buildTree(i, e);
    return r;
}

TreeNode *deserialize(std::string data)
{
    std::vector<int> preorder;
    std::stringstream ss(data);
    for (std::string s; ss >> s;)
    {
        preorder.push_back(std::stoi(s));
    }
    return buildTree(preorder.begin(), preorder.end());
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
    TreeNode *root = new TreeNode(2);
    root->left = new TreeNode(1);
    root->right = new TreeNode(3);

    std::string data = serialize(root);
    TreeNode *restored = deserialize(data);

    assert(serialize(restored) == data);
    assert(restored->val == 2);
    assert(restored->left->val == 1);
    assert(restored->right->val == 3);
    freeTree(root);
    freeTree(restored);

    root = new TreeNode(5);
    root->left = new TreeNode(3);
    root->left->left = new TreeNode(2);
    root->left->right = new TreeNode(4);
    root->right = new TreeNode(8);
    root->right->left = new TreeNode(7);

    data = serialize(root);
    restored = deserialize(data);
    assert(serialize(restored) == data);
    freeTree(root);
    freeTree(restored);

    assert(serialize(nullptr).empty());
    assert(deserialize("") == nullptr);
}
