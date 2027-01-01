def dfs(graph, source):
    """Return the vertices reachable from source in the order they are discovered."""
    order = []
    discovered = set()

    def visit(u):
        discovered.add(u)
        order.append(u)
        for v in graph[u]:
            if v not in discovered:
                visit(v)

    visit(source)
    return order
