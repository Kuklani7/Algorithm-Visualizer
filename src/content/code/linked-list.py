class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


class LinkedList:
    def __init__(self):
        self.head = None

    def insert(self, index, value):
        if index == 0:
            self.head = Node(value, self.head)
            return
        before = self._node(index - 1)
        before.next = Node(value, before.next)

    def delete(self, index):
        if index == 0:
            if self.head is None:
                raise IndexError(index)
            self.head = self.head.next
            return
        before = self._node(index - 1)
        if before.next is None:
            raise IndexError(index)
        before.next = before.next.next

    def search(self, value):
        for i, found in enumerate(self):
            if found == value:
                return i
        return -1

    def reverse(self):
        previous, current = None, self.head
        while current:
            current.next, previous, current = previous, current, current.next
        self.head = previous

    def _node(self, index):
        node = self.head
        while node and index > 0:
            node, index = node.next, index - 1
        if node is None or index < 0:
            raise IndexError(index)
        return node

    def __iter__(self):
        node = self.head
        while node:
            yield node.value
            node = node.next
