class Node:
    def __init__(self, value):
        self.value = value
        self.previous = None
        self.next = None


class DoublyLinkedList:
    def __init__(self):
        self.head = None
        self.tail = None

    def insert_head(self, value):
        return self._insert(None, value, self.head)

    def insert_tail(self, value):
        return self._insert(self.tail, value, None)

    def insert_after(self, node, value):
        return self._insert(node, value, node.next)

    def delete(self, node):
        """Unlink a node in O(1). Its own pointers lead to both neighbors."""
        if node.previous:
            node.previous.next = node.next
        else:
            self.head = node.next
        if node.next:
            node.next.previous = node.previous
        else:
            self.tail = node.previous

    def __iter__(self):
        node = self.head
        while node:
            yield node.value
            node = node.next

    def __reversed__(self):
        node = self.tail
        while node:
            yield node.value
            node = node.previous

    def _insert(self, before, value, after):
        node = Node(value)
        node.previous, node.next = before, after
        if before:
            before.next = node
        else:
            self.head = node
        if after:
            after.previous = node
        else:
            self.tail = node
        return node
