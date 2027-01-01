from collections import deque


def topological_sort(graph):
    """Return a topological order, or None if the graph has a cycle."""
    in_degree = {u: 0 for u in graph}
    for u in graph:
        for v in graph[u]:
            in_degree[v] += 1
    ready = deque(u for u in graph if in_degree[u] == 0)
    order = []
    while ready:
        u = ready.popleft()
        order.append(u)
        for v in graph[u]:
            in_degree[v] -= 1
            if in_degree[v] == 0:
                ready.append(v)
    return order if len(order) == len(graph) else None
