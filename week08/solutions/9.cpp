// Time:
//      BSTIterator: O(H)
//      hasNext: O(1)
//      next: amortized O(1)
//      hasPrev: O(1)
//      prev: O(1)
// Space: O(N)

#include <cassert>
#include <stack>
#include <vector>

struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};

class BSTIterator
{
    std::vector<int> seen;
    int i = -1;
    std::stack<TreeNode *> s;
    void pushNodes(TreeNode *root)
    {
        while (root)
        {
            s.push(root);
            root = root->left;
        }
    }

public:
    BSTIterator(TreeNode *root)
    {
        pushNodes(root);
    }

    bool hasNext()
    {
        return i + 1 < (int)seen.size() || !s.empty();
    }

    int next()
    {
        i++;
        if (i == (int)seen.size())
        {
            TreeNode *node = s.top();
            s.pop();
            seen.push_back(node->val);
            pushNodes(node->right);
            return node->val;
        }
        return seen[i];
    }

    bool hasPrev()
    {
        return i > 0;
    }

    int prev()
    {
        return seen[--i];
    }
};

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
    return new TreeNode(7,
                        new TreeNode(3),
                        new TreeNode(15, new TreeNode(9), new TreeNode(20)));
}

int main()
{
    TreeNode *root = sampleTree();
    BSTIterator iterator(root);

    assert(iterator.next() == 3);
    assert(iterator.next() == 7);
    assert(iterator.prev() == 3);
    assert(iterator.next() == 7);
    assert(iterator.hasNext());
    assert(iterator.next() == 9);
    assert(iterator.next() == 15);
    assert(iterator.next() == 20);
    assert(!iterator.hasNext());
    assert(iterator.hasPrev());
    assert(iterator.prev() == 15);
    assert(iterator.prev() == 9);

    freeTree(root);

    BSTIterator empty(nullptr);
    assert(!empty.hasNext());
    assert(!empty.hasPrev());

    TreeNode *single = new TreeNode(1);
    BSTIterator one(single);
    assert(one.hasNext());
    assert(one.next() == 1);
    assert(!one.hasNext());
    assert(!one.hasPrev());
    freeTree(single);
}
