class Stack:
    def __init__(self):
        self._items = []

    def push(self, value):
        self._items.append(value)

    def pop(self):
        if not self._items:
            raise IndexError("stack underflow")
        return self._items.pop()

    def peek(self):
        if not self._items:
            raise IndexError("the stack is empty")
        return self._items[-1]

    def clear(self):
        self._items.clear()

    def __len__(self):
        return len(self._items)
