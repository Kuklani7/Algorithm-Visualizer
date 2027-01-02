def can_partition(numbers):
    """Tell whether positive integers can be split into two groups with equal sums."""
    total = sum(numbers)
    if total % 2 == 1:
        return False
    half = total // 2
    reachable = [True] + [False] * half
    for number in numbers:
        # Downward, so that no number is used twice.
        for s in range(half, number - 1, -1):
            reachable[s] = reachable[s] or reachable[s - number]
    return reachable[half]
