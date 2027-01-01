def maximum_subarray(a, lo=0, hi=None):
    """Return the largest sum of a nonempty contiguous part of a."""
    if hi is None:
        hi = len(a) - 1
    if lo == hi:
        return a[lo]
    mid = (lo + hi) // 2
    left = maximum_subarray(a, lo, mid)
    right = maximum_subarray(a, mid + 1, hi)
    crossing = best_prefix(a[lo : mid + 1][::-1]) + best_prefix(a[mid + 1 : hi + 1])
    return max(left, right, crossing)


def best_prefix(values):
    best, total = float("-inf"), 0
    for value in values:
        total += value
        best = max(best, total)
    return best
