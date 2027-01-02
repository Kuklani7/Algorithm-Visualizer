def dag_shortest_paths(graph, source):
    """graph[u] lists (v, weight) pairs of an acyclic graph. Weights may be negative."""
    order, visited = [], set()

    def visit(u):
        visited.add(u)
        for v, _ in graph[u]:
            if v not in visited:
                visit(v)
        order.append(u)

    visit(source)
    distance = {source: 0}
    previous = {}
    for u in reversed(order):
        for v, weight in graph[u]:
            if distance[u] + weight < distance.get(v, float("inf")):
                distance[v] = distance[u] + weight
                previous[v] = u
    return distance, previous
