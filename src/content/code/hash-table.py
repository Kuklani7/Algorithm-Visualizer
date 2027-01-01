class HashTable:
    MAX_LOAD = 0.75

    def __init__(self, capacity=8):
        self._buckets = [[] for _ in range(capacity)]
        self._size = 0

    def put(self, key, value):
        bucket = self._bucket(key)
        for i, (existing, _) in enumerate(bucket):
            if existing == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))
        self._size += 1
        if self._size / len(self._buckets) > self.MAX_LOAD:
            self._resize()

    def get(self, key, default=None):
        for existing, value in self._bucket(key):
            if existing == key:
                return value
        return default

    def delete(self, key):
        bucket = self._bucket(key)
        for i, (existing, _) in enumerate(bucket):
            if existing == key:
                del bucket[i]
                self._size -= 1
                return True
        return False

    def _bucket(self, key):
        # Easy to follow by hand, but too weak for real use: anagrams collide.
        return self._buckets[sum(map(ord, key)) % len(self._buckets)]

    def _resize(self):
        entries = [entry for bucket in self._buckets for entry in bucket]
        self._buckets = [[] for _ in range(2 * len(self._buckets))]
        for key, value in entries:
            self._bucket(key).append((key, value))

    def __len__(self):
        return self._size
