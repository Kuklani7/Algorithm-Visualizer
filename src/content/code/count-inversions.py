def count_inversions(a):
    """Return a sorted copy and the number of pairs that are out of order."""
    if len(a) <= 1:
        return a[:], 0
    mid = len(a) // 2
    left, in_left = count_inversions(a[:mid])
    right, in_right = count_inversions(a[mid:])
    merged = []
    split = 0
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
            split += len(left) - i  # Everything left in the first half is larger.
    return merged + left[i:] + right[j:], in_left + in_right + split
