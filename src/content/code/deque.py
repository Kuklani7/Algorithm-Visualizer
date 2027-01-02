class Deque:
    """A double-ended queue in a circular array that grows when it is full."""

    def __init__(self, capacity=4):
        self._slots = [None] * capacity
        self._front = 0
        self._size = 0

    def __len__(self):
        return self._size

    def push_front(self, value):
        self._grow_if_full()
        self._front = (self._front - 1) % len(self._slots)
        self._slots[self._front] = value
        self._size += 1

    def push_back(self, value):
        self._grow_if_full()
        self._slots[(self._front + self._size) % len(self._slots)] = value
        self._size += 1

    def pop_front(self):
        if self._size == 0:
            raise IndexError("pop from an empty deque")
        value = self._slots[self._front]
        self._slots[self._front] = None
        self._front = (self._front + 1) % len(self._slots)
        self._size -= 1
        return value

    def pop_back(self):
        if self._size == 0:
            raise IndexError("pop from an empty deque")
        back = (self._front + self._size - 1) % len(self._slots)
        value = self._slots[back]
        self._slots[back] = None
        self._size -= 1
        return value

    def _grow_if_full(self):
        n = len(self._slots)
        if self._size == n:
            self._slots = [self._slots[(self._front + i) % n] for i in range(n)] + [None] * n
            self._front = 0
