#include <cassert>
#include <string>

struct Node
{
    char data;
    Node *left;
    Node *right;
    Node(char data = 0, Node *left = nullptr, Node *right = nullptr) : data(data), left(left), right(right) {}
};

Node *build(const std::string &s)
{
    if (s.empty())
    {
        return nullptr;
    }

    size_t middle = s.length() / 2;

    return new Node(s[middle], build(s.substr(0, middle)), build(s.substr(middle + 1)));
}

int count(const std::string &s, char c)
{
    int result = 0;

    for (size_t i = 0; i < s.length(); i++)
    {
        if (s[i] == c)
        {
            result++;
        }
    }

    return result;
}

std::string maxCountPath(Node *root, char c)
{
    if (!root)
    {
        return std::string();
    }

    std::string left = maxCountPath(root->left, c);
    std::string right = maxCountPath(root->right, c);

    std::string best = count(left, c) >= count(right, c) ? left : right;

    return root->data + best;
}

void freeTree(Node *root)
{
    if (!root)
    {
        return;
    }

    freeTree(root->left);
    freeTree(root->right);
    delete root;
}

std::string inorder(Node *root)
{
    if (!root)
    {
        return std::string();
    }

    return inorder(root->left) + root->data + inorder(root->right);
}

int main()
{
    Node *root = build("abcde");

    assert(root->data == 'c');
    assert(root->left->data == 'b');
    assert(root->right->data == 'e');
    assert(inorder(root) == "abcde");
    freeTree(root);

    root = build("aaXXX");
    assert(root->data == 'X');
    assert(inorder(root) == "aaXXX");
    assert(maxCountPath(root, 'a') == "Xaa");
    assert(maxCountPath(root, 'X') == "XXX");
    freeTree(root);

    root = build("z");
    assert(root->data == 'z' && !root->left && !root->right);
    assert(maxCountPath(root, 'z') == "z");
    freeTree(root);

    root = build("ab");
    assert(root->data == 'b');
    assert(root->left->data == 'a');
    assert(root->right == nullptr);
    freeTree(root);

    assert(build("") == nullptr);
    assert(maxCountPath(nullptr, 'a').empty());
}
