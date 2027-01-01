def radix_sort(a):
    """Return a sorted copy of a list of nonnegative integers."""
    a = a[:]
    place = 1
    while a and max(a) // place > 0:
        buckets = [[] for _ in range(10)]
        for value in a:
            buckets[value // place % 10].append(value)
        a = [value for bucket in buckets for value in bucket]
        place *= 10
    return a
