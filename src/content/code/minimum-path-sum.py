def minimum_path_sum(cost):
    """Return the cheapest path sum from the top left to the bottom right."""
    rows, columns = len(cost), len(cost[0])
    best = [[0] * columns for _ in range(rows)]
    for r in range(rows):
        for c in range(columns):
            if r == 0 and c == 0:
                before = 0
            elif r == 0:
                before = best[r][c - 1]
            elif c == 0:
                before = best[r - 1][c]
            else:
                before = min(best[r - 1][c], best[r][c - 1])
            best[r][c] = cost[r][c] + before
    return best[-1][-1]
