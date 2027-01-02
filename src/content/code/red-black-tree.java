import java.util.*;

class RedBlackTree {
    static class Node {
        int key;
        boolean red = true;
        Node parent;
        final Node[] child = new Node[2]; // Left and right.

        Node(int key, Node parent) {
            this.key = key;
            this.parent = parent;
        }
    }

    Node root;

    Node find(int key) {
        Node node = root;
        while (node != null && node.key != key) node = node.child[key > node.key ? 1 : 0];
        return node;
    }

    void insert(int key) {
        Node parent = null;
        for (Node at = root; at != null; at = at.child[key > at.key ? 1 : 0]) {
            if (at.key == key) return;
            parent = at;
        }
        Node node = new Node(key, parent);
        if (parent == null) root = node;
        else parent.child[key > parent.key ? 1 : 0] = node;

        while (isRed(node.parent)) {
            parent = node.parent;
            Node grandparent = parent.parent;
            int side = sideOf(parent);
            Node uncle = grandparent.child[1 - side];
            if (isRed(uncle)) {
                parent.red = false;
                uncle.red = false;
                grandparent.red = true;
                node = grandparent;
                continue;
            }
            if (node == parent.child[1 - side]) {
                rotate(parent, side);
                parent = node;
            }
            parent.red = false;
            grandparent.red = true;
            rotate(grandparent, 1 - side);
            break;
        }
        root.red = false;
    }

    void delete(int key) {
        Node node = find(key);
        if (node == null) return;
        if (node.child[0] != null && node.child[1] != null) {
            Node successor = node.child[1];
            while (successor.child[0] != null) successor = successor.child[0];
            node.key = successor.key;
            node = successor;
        }
        Node child = node.child[0] != null ? node.child[0] : node.child[1];
        Node parent = node.parent;
        int side = sideOf(node);
        replace(node, child);
        if (!node.red) repair(child, parent, side);
    }

    /** The subtree at this side of parent lacks one black node. */
    private void repair(Node node, Node parent, int side) {
        while (parent != null && !isRed(node)) {
            Node sibling = parent.child[1 - side];
            if (sibling.red) {
                sibling.red = false;
                parent.red = true;
                rotate(parent, side);
                sibling = parent.child[1 - side];
            }
            if (!isRed(sibling.child[0]) && !isRed(sibling.child[1])) {
                sibling.red = true;
                node = parent;
                parent = node.parent;
                side = sideOf(node);
                continue;
            }
            if (!isRed(sibling.child[1 - side])) {
                sibling.child[side].red = false;
                sibling.red = true;
                rotate(sibling, 1 - side);
                sibling = parent.child[1 - side];
            }
            sibling.red = parent.red;
            parent.red = false;
            sibling.child[1 - side].red = false;
            rotate(parent, side);
            return;
        }
        if (node != null) node.red = false;
    }

    /** Moves node down to the given side. Its other child takes its place. */
    private void rotate(Node node, int side) {
        Node top = node.child[1 - side];
        node.child[1 - side] = top.child[side];
        if (top.child[side] != null) top.child[side].parent = node;
        replace(node, top);
        top.child[side] = node;
        node.parent = top;
    }

    private void replace(Node node, Node other) {
        if (node.parent == null) root = other;
        else node.parent.child[sideOf(node)] = other;
        if (other != null) other.parent = node.parent;
    }

    private static int sideOf(Node node) {
        return node.parent != null && node == node.parent.child[1] ? 1 : 0;
    }

    private static boolean isRed(Node node) {
        return node != null && node.red; // Missing children are black.
    }
}
