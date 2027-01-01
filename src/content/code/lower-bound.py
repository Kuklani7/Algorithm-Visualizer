def lower_bound(a, target):
    """Return the first index whose value is at least target, or len(a)."""
    left, right = 0, len(a)
    while left < right:
        mid = (left + right) // 2
        if a[mid] < target:
            left = mid + 1
        else:
            right = mid
    return left
