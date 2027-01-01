from collections import deque


def zero_one_bfs(graph, source):
    """graph[u] lists (v, weight) pairs whose weights are all 0 or 1."""
    distance = {source: 0}
    queue = deque([(0, source)])
    while queue:
        d, u = queue.popleft()
        if d > distance[u]:
            continue  # A better entry was processed earlier.
        for v, weight in graph[u]:
            if d + weight < distance.get(v, float("inf")):
                distance[v] = d + weight
                if weight == 0:
                    queue.appendleft((d, v))
                else:
                    queue.append((d + 1, v))
    return distance
