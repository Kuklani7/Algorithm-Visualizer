class CircularQueue:
    def __init__(self, capacity):
        self._slots = [None] * capacity
        self._front = 0
        self._size = 0

    def enqueue(self, value):
        if self._size == len(self._slots):
            raise OverflowError("the queue is full")
        self._slots[(self._front + self._size) % len(self._slots)] = value
        self._size += 1

    def dequeue(self):
        value = self.peek()
        self._slots[self._front] = None
        self._front = (self._front + 1) % len(self._slots)
        self._size -= 1
        return value

    def peek(self):
        if self._size == 0:
            raise IndexError("the queue is empty")
        return self._slots[self._front]

    def __len__(self):
        return self._size
