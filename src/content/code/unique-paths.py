def unique_paths(walls):
    """Count the paths from the top left to the bottom right, moving right or down."""
    columns = len(walls[0])
    ways = [0] * columns
    ways[0] = 1
    for row in walls:
        for c in range(columns):
            if row[c]:
                ways[c] = 0
            elif c > 0:
                ways[c] += ways[c - 1]
    return ways[-1]
