def counting_sort(a):
    """Return a sorted copy of a list of integers."""
    if not a:
        return []
    low = min(a)
    count = [0] * (max(a) - low + 1)
    for value in a:
        count[value - low] += 1
    for i in range(1, len(count)):
        count[i] += count[i - 1]
    output = [0] * len(a)
    for value in reversed(a):  # Backwards, so that equal values keep their order.
        count[value - low] -= 1
        output[count[value - low]] = value
    return output
