class UnionFind:
    def __init__(self, n):
        self._parent = list(range(n))
        self._rank = [0] * n
        self.components = n

    def find(self, x):
        root = x
        while self._parent[root] != root:
            root = self._parent[root]
        while self._parent[x] != root:  # Path compression.
            self._parent[x], x = root, self._parent[x]
        return root

    def union(self, x, y):
        """Merge two sets. Return False if they were already the same."""
        a, b = self.find(x), self.find(y)
        if a == b:
            return False
        if self._rank[a] < self._rank[b]:
            a, b = b, a
        self._parent[b] = a
        if self._rank[a] == self._rank[b]:
            self._rank[a] += 1
        self.components -= 1
        return True
