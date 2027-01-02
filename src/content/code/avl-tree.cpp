#include <algorithm>
#include <memory>
#include <utility>
#include <vector>

struct Node {
    int key;
    int height = 1;
    std::unique_ptr<Node> left = nullptr, right = nullptr;
};
using Tree = std::unique_ptr<Node>;

int height(const Tree& tree) { return tree ? tree->height : 0; }
void update(Tree& tree) { tree->height = 1 + std::max(height(tree->left), height(tree->right)); }

void rotate_right(Tree& tree) {
    Tree top = std::move(tree->left);
    tree->left = std::move(top->right);
    update(tree);
    top->right = std::move(tree);
    tree = std::move(top);
    update(tree);
}

void rotate_left(Tree& tree) {
    Tree top = std::move(tree->right);
    tree->right = std::move(top->left);
    update(tree);
    top->left = std::move(tree);
    tree = std::move(top);
    update(tree);
}

void rebalance(Tree& tree) {
    update(tree);
    int balance = height(tree->left) - height(tree->right);
    if (balance > 1) {
        if (height(tree->left->left) < height(tree->left->right)) rotate_left(tree->left);
        rotate_right(tree);
    } else if (balance < -1) {
        if (height(tree->right->right) < height(tree->right->left)) rotate_right(tree->right);
        rotate_left(tree);
    }
}

void insert(Tree& tree, int key) {
    if (!tree) {
        tree = std::make_unique<Node>(Node{key});
        return;
    }
    if (key < tree->key) insert(tree->left, key);
    else if (key > tree->key) insert(tree->right, key);
    rebalance(tree);
}

void erase(Tree& tree, int key) {
    if (!tree) return;
    if (key < tree->key) {
        erase(tree->left, key);
    } else if (key > tree->key) {
        erase(tree->right, key);
    } else if (!tree->left || !tree->right) {
        Tree child = std::move(tree->left ? tree->left : tree->right);
        tree = std::move(child);
        return;
    } else {
        Node* successor = tree->right.get();
        while (successor->left) successor = successor->left.get();
        tree->key = successor->key;
        erase(tree->right, tree->key);
    }
    rebalance(tree);
}

void inorder(const Tree& tree, std::vector<int>& keys) {
    if (!tree) return;
    inorder(tree->left, keys);
    keys.push_back(tree->key);
    inorder(tree->right, keys);
}
