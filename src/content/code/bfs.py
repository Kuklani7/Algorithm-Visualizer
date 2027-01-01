from collections import deque


def bfs(graph, source):
    """Return the distance in edges from source to every reachable vertex."""
    distance = {source: 0}
    queue = deque([source])
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if v not in distance:
                distance[v] = distance[u] + 1
                queue.append(v)
    return distance
