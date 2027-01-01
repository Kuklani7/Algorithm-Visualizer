def knapsack(weights, values, capacity):
    """Return the best value and the indices of the chosen items."""
    n = len(weights)
    best = [[0] * (capacity + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for w in range(capacity + 1):
            best[i][w] = best[i - 1][w]
            if weights[i - 1] <= w:
                take = values[i - 1] + best[i - 1][w - weights[i - 1]]
                best[i][w] = max(best[i][w], take)

    chosen, w = [], capacity
    for i in range(n, 0, -1):
        if best[i][w] != best[i - 1][w]:
            chosen.append(i - 1)
            w -= weights[i - 1]
    return best[n][capacity], chosen[::-1]
