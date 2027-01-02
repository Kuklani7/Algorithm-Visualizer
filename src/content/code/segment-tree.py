class SegmentTree:
    """Range queries for any associative operation, such as min, max or addition."""

    def __init__(self, values, combine, neutral):
        self._n = len(values)
        self._combine = combine
        self._neutral = neutral
        self._tree = [neutral] * (4 * self._n)
        self._build(1, 0, self._n - 1, values)

    def _build(self, v, low, high, values):
        if low == high:
            self._tree[v] = values[low]
            return
        middle = (low + high) // 2
        self._build(2 * v, low, middle, values)
        self._build(2 * v + 1, middle + 1, high, values)
        self._tree[v] = self._combine(self._tree[2 * v], self._tree[2 * v + 1])

    def query(self, left, right):
        """Combine the values from left to right, both included."""
        return self._query(1, 0, self._n - 1, left, right)

    def _query(self, v, low, high, left, right):
        if right < low or high < left:
            return self._neutral
        if left <= low and high <= right:
            return self._tree[v]
        middle = (low + high) // 2
        return self._combine(
            self._query(2 * v, low, middle, left, right),
            self._query(2 * v + 1, middle + 1, high, left, right),
        )

    def update(self, index, value):
        self._update(1, 0, self._n - 1, index, value)

    def _update(self, v, low, high, index, value):
        if low == high:
            self._tree[v] = value
            return
        middle = (low + high) // 2
        if index <= middle:
            self._update(2 * v, low, middle, index, value)
        else:
            self._update(2 * v + 1, middle + 1, high, index, value)
        self._tree[v] = self._combine(self._tree[2 * v], self._tree[2 * v + 1])
