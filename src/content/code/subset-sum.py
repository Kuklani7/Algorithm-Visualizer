def subset_sum(values, target):
    """Tell whether some of the nonnegative values add up to target."""
    n = len(values)
    possible = [[s == 0 for s in range(target + 1)] for _ in range(n + 1)]
    for i in range(1, n + 1):
        value = values[i - 1]
        for s in range(target + 1):
            possible[i][s] = possible[i - 1][s] or (
                value <= s and possible[i - 1][s - value]
            )
    return possible[n][target]
