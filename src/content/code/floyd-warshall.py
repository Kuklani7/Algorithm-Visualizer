def floyd_warshall(weights):
    """weights[i][j] is the edge weight, 0 on the diagonal and infinity without an edge."""
    n = len(weights)
    distance = [row[:] for row in weights]
    for k in range(n):
        for i in range(n):
            for j in range(n):
                through_k = distance[i][k] + distance[k][j]
                if through_k < distance[i][j]:
                    distance[i][j] = through_k
    has_negative_cycle = any(distance[i][i] < 0 for i in range(n))
    return distance, has_negative_cycle
