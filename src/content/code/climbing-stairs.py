def climbing_stairs(n):
    """Count the ways to climb n stairs in steps of 1 or 2."""
    ways = [1] * (n + 1)
    for i in range(2, n + 1):
        ways[i] = ways[i - 1] + ways[i - 2]
    return ways[n]
