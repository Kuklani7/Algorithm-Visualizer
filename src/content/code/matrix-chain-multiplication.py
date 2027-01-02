def matrix_chain(p):
    """Matrix i is p[i] x p[i + 1]. Return the lowest cost and the order as text."""
    n = len(p) - 1
    cost = [[0] * n for _ in range(n)]
    split = [[0] * n for _ in range(n)]
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            cost[i][j] = float("inf")
            for k in range(i, j):
                total = cost[i][k] + cost[k + 1][j] + p[i] * p[k + 1] * p[j + 1]
                if total < cost[i][j]:
                    cost[i][j], split[i][j] = total, k

    def order(i, j):
        if i == j:
            return f"A{i + 1}"
        k = split[i][j]
        return f"({order(i, k)} {order(k + 1, j)})"

    return cost[0][n - 1], order(0, n - 1)
