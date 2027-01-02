class FenwickTree:
    """Prefix sums of a changing array. Positions start at 1."""

    def __init__(self, values):
        self._tree = [0, *values]
        for i in range(1, len(self._tree)):
            parent = i + (i & -i)
            if parent < len(self._tree):
                self._tree[parent] += self._tree[i]

    def add(self, i, delta):
        while i < len(self._tree):
            self._tree[i] += delta
            i += i & -i

    def prefix_sum(self, i):
        total = 0
        while i > 0:
            total += self._tree[i]
            i -= i & -i
        return total

    def range_sum(self, left, right):
        return self.prefix_sum(right) - self.prefix_sum(left - 1)
