import random


def quick_select(a, k):
    """Return the k-th smallest value, counting from 1. Reorders a."""
    lo, hi = 0, len(a) - 1
    while True:
        p = partition(a, lo, hi)
        if p == k - 1:
            return a[p]
        if k - 1 < p:
            hi = p - 1
        else:
            lo = p + 1


def partition(a, lo, hi):
    chosen = random.randint(lo, hi)
    a[chosen], a[hi] = a[hi], a[chosen]
    i = lo
    for j in range(lo, hi):
        if a[j] < a[hi]:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]
    return i
