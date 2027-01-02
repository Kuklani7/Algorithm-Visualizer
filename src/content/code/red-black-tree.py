class Node:
    def __init__(self, key, parent):
        self.key = key
        self.red = True
        self.parent = parent
        self.child = [None, None]  # Left and right.


def is_red(node):
    return node is not None and node.red  # Missing children are black.


class RedBlackTree:
    def __init__(self):
        self.root = None

    def find(self, key):
        node = self.root
        while node and node.key != key:
            node = node.child[key > node.key]
        return node

    def insert(self, key):
        parent, node = None, self.root
        while node:
            if node.key == key:
                return
            parent, node = node, node.child[key > node.key]
        node = Node(key, parent)
        if parent:
            parent.child[key > parent.key] = node
        else:
            self.root = node

        while is_red(node.parent):
            parent, grandparent = node.parent, node.parent.parent
            side = int(parent is grandparent.child[1])
            uncle = grandparent.child[1 - side]
            if is_red(uncle):
                parent.red = uncle.red = False
                grandparent.red = True
                node = grandparent
                continue
            if node is parent.child[1 - side]:
                self._rotate(parent, side)
                parent = node
            parent.red, grandparent.red = False, True
            self._rotate(grandparent, 1 - side)
            break
        self.root.red = False

    def delete(self, key):
        node = self.find(key)
        if node is None:
            return
        if node.child[0] and node.child[1]:
            successor = node.child[1]
            while successor.child[0]:
                successor = successor.child[0]
            node.key = successor.key
            node = successor
        child, parent = node.child[0] or node.child[1], node.parent
        side = int(parent is not None and node is parent.child[1])
        self._replace(node, child)
        if not node.red:
            self._repair(child, parent, side)

    def _repair(self, node, parent, side):
        """The subtree at this side of parent lacks one black node."""
        while parent and not is_red(node):
            sibling = parent.child[1 - side]
            if sibling.red:
                sibling.red, parent.red = False, True
                self._rotate(parent, side)
                sibling = parent.child[1 - side]
            if not is_red(sibling.child[0]) and not is_red(sibling.child[1]):
                sibling.red = True
                node, parent = parent, parent.parent
                side = int(parent is not None and node is parent.child[1])
                continue
            if not is_red(sibling.child[1 - side]):
                sibling.child[side].red, sibling.red = False, True
                self._rotate(sibling, 1 - side)
                sibling = parent.child[1 - side]
            sibling.red, parent.red = parent.red, False
            sibling.child[1 - side].red = False
            self._rotate(parent, side)
            return
        if node:
            node.red = False

    def _rotate(self, node, side):
        """Move node down to the given side. Its other child takes its place."""
        top = node.child[1 - side]
        node.child[1 - side] = top.child[side]
        if top.child[side]:
            top.child[side].parent = node
        self._replace(node, top)
        top.child[side] = node
        node.parent = top

    def _replace(self, node, other):
        if node.parent is None:
            self.root = other
        else:
            node.parent.child[int(node is node.parent.child[1])] = other
        if other:
            other.parent = node.parent
