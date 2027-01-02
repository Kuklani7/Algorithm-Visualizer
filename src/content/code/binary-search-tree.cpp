#include <memory>
#include <utility>
#include <vector>

struct Node {
    int key;
    std::unique_ptr<Node> left, right;
};
using Tree = std::unique_ptr<Node>;

/** The pointer at which key is stored, or the empty one at which it belongs. */
Tree& locate(Tree& root, int key) {
    Tree* link = &root;
    while (*link && (*link)->key != key) link = key < (*link)->key ? &(*link)->left : &(*link)->right;
    return *link;
}

bool contains(Tree& root, int key) { return locate(root, key) != nullptr; }

void insert(Tree& root, int key) {
    Tree& link = locate(root, key);
    if (!link) link = std::make_unique<Node>(Node{key, nullptr, nullptr});
}

void erase(Tree& root, int key) {
    Tree& link = locate(root, key);
    if (!link) return;
    if (link->left && link->right) {
        Node* successor = link->right.get();
        while (successor->left) successor = successor->left.get();
        int next = successor->key;
        erase(link->right, next);
        link->key = next;
    } else {
        Tree child = std::move(link->left ? link->left : link->right);
        link = std::move(child);
    }
}

void inorder(const Tree& tree, std::vector<int>& keys) {
    if (!tree) return;
    inorder(tree->left, keys);
    keys.push_back(tree->key);
    inorder(tree->right, keys);
}
