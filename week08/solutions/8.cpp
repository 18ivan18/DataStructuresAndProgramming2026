#include <cassert>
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

class BSTIteratorPrecomputed
{
    size_t idx;
    std::vector<int> v;

    void inorder(TreeNode *root, std::vector<int> &v)
    {
        if (root == nullptr)
        {
            return;
        }

        inorder(root->left, v);
        v.push_back(root->val);
        inorder(root->right, v);
    }

public:
    BSTIteratorPrecomputed(TreeNode *root)
    {
        inorder(root, v);
        idx = 0;
    }

    int next()
    {
        if (idx < v.size())
        {
            return v[idx++];
        }
        return -1;
    }

    bool hasNext()
    {
        return idx < v.size();
    }
};

#include <stack>

// 0(h) memory, where h is the height of the tree
class BSTIterator
{
public:
    std::stack<TreeNode *> s;
    BSTIterator(TreeNode *root)
    {
        partialInorder(root);
    }

    void partialInorder(TreeNode *root)
    {
        while (root != nullptr)
        {
            s.push(root);
            root = root->left;
        }
    }

    int next()
    {
        TreeNode *top = s.top();
        s.pop();
        partialInorder(top->right);
        return top->val;
    }

    bool hasNext()
    {
        return !s.empty();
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
    assert(iterator.hasNext());
    assert(iterator.next() == 9);
    assert(iterator.hasNext());
    assert(iterator.next() == 15);
    assert(iterator.hasNext());
    assert(iterator.next() == 20);
    assert(!iterator.hasNext());

    BSTIteratorPrecomputed precomputed(root);
    assert(precomputed.next() == 3);
    assert(precomputed.next() == 7);
    assert(precomputed.next() == 9);
    assert(precomputed.next() == 15);
    assert(precomputed.next() == 20);
    assert(!precomputed.hasNext());

    freeTree(root);

    BSTIterator empty(nullptr);
    assert(!empty.hasNext());

    BSTIteratorPrecomputed emptyPrecomputed(nullptr);
    assert(!emptyPrecomputed.hasNext());

    TreeNode *single = new TreeNode(1);
    BSTIterator one(single);
    assert(one.hasNext());
    assert(one.next() == 1);
    assert(!one.hasNext());
    freeTree(single);
}
