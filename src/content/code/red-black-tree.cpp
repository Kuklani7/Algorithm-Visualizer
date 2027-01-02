#include <array>

class RedBlackTree {
public:
    struct Node {
        int key;
        Node* parent;
        bool red = true;
        std::array<Node*, 2> child{};  // Left and right.
    };
    Node* root = nullptr;

    RedBlackTree() = default;
    RedBlackTree(const RedBlackTree&) = delete;
    RedBlackTree& operator=(const RedBlackTree&) = delete;
    ~RedBlackTree() { clear(root); }

    Node* find(int key) const {
        Node* node = root;
        while (node && node->key != key) node = node->child[key > node->key];
        return node;
    }

    void insert(int key) {
        Node* parent = nullptr;
        for (Node* at = root; at; at = at->child[key > at->key]) {
            if (at->key == key) return;
            parent = at;
        }
        Node* node = new Node{key, parent};
        (parent ? parent->child[key > parent->key] : root) = node;

        while (is_red(node->parent)) {
            parent = node->parent;
            Node* grandparent = parent->parent;
            int side = side_of(parent);
            Node* uncle = grandparent->child[1 - side];
            if (is_red(uncle)) {
                parent->red = uncle->red = false;
                grandparent->red = true;
                node = grandparent;
                continue;
            }
            if (node == parent->child[1 - side]) {
                rotate(parent, side);
                parent = node;
            }
            parent->red = false;
            grandparent->red = true;
            rotate(grandparent, 1 - side);
            break;
        }
        root->red = false;
    }

    void erase(int key) {
        Node* node = find(key);
        if (!node) return;
        if (node->child[0] && node->child[1]) {
            Node* successor = node->child[1];
            while (successor->child[0]) successor = successor->child[0];
            node->key = successor->key;
            node = successor;
        }
        Node* child = node->child[0] ? node->child[0] : node->child[1];
        int side = side_of(node);
        replace(node, child);
        if (!node->red) repair(child, node->parent, side);
        delete node;
    }

private:
    static bool is_red(const Node* node) { return node && node->red; }  // Missing nodes are black.
    static int side_of(const Node* node) {
        return node->parent && node == node->parent->child[1];
    }

    /** The subtree at this side of parent lacks one black node. */
    void repair(Node* node, Node* parent, int side) {
        while (parent && !is_red(node)) {
            Node* sibling = parent->child[1 - side];
            if (sibling->red) {
                sibling->red = false;
                parent->red = true;
                rotate(parent, side);
                sibling = parent->child[1 - side];
            }
            if (!is_red(sibling->child[0]) && !is_red(sibling->child[1])) {
                sibling->red = true;
                node = parent;
                parent = node->parent;
                side = side_of(node);
                continue;
            }
            if (!is_red(sibling->child[1 - side])) {
                sibling->child[side]->red = false;
                sibling->red = true;
                rotate(sibling, 1 - side);
                sibling = parent->child[1 - side];
            }
            sibling->red = parent->red;
            parent->red = false;
            sibling->child[1 - side]->red = false;
            rotate(parent, side);
            return;
        }
        if (node) node->red = false;
    }

    /** Moves node down to the given side. Its other child takes its place. */
    void rotate(Node* node, int side) {
        Node* top = node->child[1 - side];
        node->child[1 - side] = top->child[side];
        if (top->child[side]) top->child[side]->parent = node;
        replace(node, top);
        top->child[side] = node;
        node->parent = top;
    }

    void replace(Node* node, Node* other) {
        (node->parent ? node->parent->child[side_of(node)] : root) = other;
        if (other) other->parent = node->parent;
    }

    static void clear(Node* node) {
        if (!node) return;
        clear(node->child[0]);
        clear(node->child[1]);
        delete node;
    }
};
