class MinHeap:
    def __init__(self, values=()):
        self._items = list(values)
        for i in range(len(self._items) // 2 - 1, -1, -1):
            self._sift_down(i)

    def insert(self, value):
        items = self._items
        items.append(value)
        i = len(items) - 1
        while i > 0 and items[i] < items[(i - 1) // 2]:
            parent = (i - 1) // 2
            items[i], items[parent] = items[parent], items[i]
            i = parent

    def extract_min(self):
        if not self._items:
            raise IndexError("the heap is empty")
        root = self._items[0]
        last = self._items.pop()
        if self._items:
            self._items[0] = last
            self._sift_down(0)
        return root

    def _sift_down(self, i):
        items = self._items
        while 2 * i + 1 < len(items):
            child = 2 * i + 1
            if child + 1 < len(items) and items[child + 1] < items[child]:
                child += 1
            if items[i] <= items[child]:
                return
            items[i], items[child] = items[child], items[i]
            i = child

    def __len__(self):
        return len(self._items)
