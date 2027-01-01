def farthest_in_future(requests, capacity):
    """Return the number of misses of the optimal eviction policy."""
    cache = set()
    misses = 0

    def next_use(item, after):
        try:
            return requests.index(item, after)
        except ValueError:
            return float("inf")

    for i, item in enumerate(requests):
        if item in cache:
            continue
        misses += 1
        if len(cache) == capacity:
            cache.remove(max(cache, key=lambda cached: next_use(cached, i + 1)))
        cache.add(item)
    return misses
