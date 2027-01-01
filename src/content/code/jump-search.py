from math import isqrt


def jump_search(a, target):
    n = len(a)
    size = max(1, isqrt(n))
    start = 0
    while start < n and a[min(start + size, n) - 1] < target:
        start += size
    for i in range(start, min(start + size, n)):
        if a[i] == target:
            return i
    return -1
