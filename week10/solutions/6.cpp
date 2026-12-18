#include <cassert>
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <vector>

struct TreeNode
{
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x = 0, TreeNode *left = nullptr, TreeNode *right = nullptr) : val(x), left(left), right(right) {}
};

TreeNode *lowestCommonAncestor(TreeNode *root, TreeNode *p, TreeNode *q)
{
    std::queue<TreeNode *> que({root});
    std::unordered_map<TreeNode *, TreeNode *> parents;
    std::unordered_set<TreeNode *> ancestors;

    while (!que.empty())
    {
        TreeNode *curr = que.front();
        que.pop();

        if (curr->left)
        {
            parents[curr->left] = curr;
            que.push(curr->left);
        }

        if (curr->right)
        {
            parents[curr->right] = curr;
            que.push(curr->right);
        }
    }

    while (p)
    {
        ancestors.insert(p);
        p = parents[p];
    }

    while (!ancestors.count(q))
    {
        q = parents[q];
    }

    return q;
}

// The same question for a binary search tree: walk down from the root while p and q are on the same side.
TreeNode *lowestCommonAncestorBST(TreeNode *root, TreeNode *p, TreeNode *q)
{
    while (root)
    {
        if (p->val < root->val && q->val < root->val)
        {
            root = root->left;
        }
        else if (p->val > root->val && q->val > root->val)
        {
            root = root->right;
        }
        else
        {
            return root;
        }
    }

    return nullptr;
}

// Builds a tree from its level order, where -1 stands for null, and keeps every node in `nodes` by value.
TreeNode *fromLevels(const std::vector<int> &levels, std::unordered_map<int, TreeNode *> &nodes)
{
    if (levels.empty() || levels[0] == -1)
    {
        return nullptr;
    }

    TreeNode *root = nodes[levels[0]] = new TreeNode(levels[0]);
    std::queue<TreeNode *> pending({root});
    size_t i = 1;

    while (!pending.empty() && i < levels.size())
    {
        TreeNode *curr = pending.front();
        pending.pop();

        for (TreeNode **child : {&curr->left, &curr->right})
        {
            if (i < levels.size() && levels[i] != -1)
            {
                *child = nodes[levels[i]] = new TreeNode(levels[i]);
                pending.push(*child);
            }

            i++;
        }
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

int main()
{
    std::unordered_map<int, TreeNode *> nodes;
    TreeNode *root = fromLevels({3, 5, 1, 6, 2, 0, 8, -1, -1, 7, 4}, nodes);

    assert(lowestCommonAncestor(root, nodes[5], nodes[1]) == nodes[3]);
    assert(lowestCommonAncestor(root, nodes[5], nodes[4]) == nodes[5]);
    assert(lowestCommonAncestor(root, nodes[7], nodes[4]) == nodes[2]);
    assert(lowestCommonAncestor(root, nodes[6], nodes[4]) == nodes[5]);
    assert(lowestCommonAncestor(root, nodes[7], nodes[8]) == nodes[3]);
    assert(lowestCommonAncestor(root, nodes[4], nodes[4]) == nodes[4]);

    freeTree(root);
    nodes.clear();

    root = fromLevels({1, 2}, nodes);

    assert(lowestCommonAncestor(root, nodes[1], nodes[2]) == nodes[1]);
    assert(lowestCommonAncestor(root, nodes[2], nodes[1]) == nodes[1]);

    freeTree(root);
    nodes.clear();

    root = fromLevels({6, 2, 8, 0, 4, 7, 9, -1, -1, 3, 5}, nodes);

    for (int p : {6, 2, 8, 0, 4, 7, 9, 3, 5})
    {
        for (int q : {6, 2, 8, 0, 4, 7, 9, 3, 5})
        {
            assert(lowestCommonAncestorBST(root, nodes[p], nodes[q]) == lowestCommonAncestor(root, nodes[p], nodes[q]));
        }
    }

    assert(lowestCommonAncestorBST(root, nodes[2], nodes[8]) == nodes[6]);
    assert(lowestCommonAncestorBST(root, nodes[2], nodes[4]) == nodes[2]);
    assert(lowestCommonAncestorBST(root, nodes[3], nodes[5]) == nodes[4]);
    assert(lowestCommonAncestorBST(root, nodes[0], nodes[5]) == nodes[2]);
    assert(lowestCommonAncestorBST(root, nodes[7], nodes[9]) == nodes[8]);

    freeTree(root);
}
