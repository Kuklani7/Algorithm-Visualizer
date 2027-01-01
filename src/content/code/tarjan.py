def tarjan(graph):
    """Return the strongly connected components of a directed graph."""
    index, low = {}, {}
    stack, on_stack = [], set()
    components = []

    def visit(u):
        index[u] = low[u] = len(index)
        stack.append(u)
        on_stack.add(u)
        for v in graph[u]:
            if v not in index:
                visit(v)
                low[u] = min(low[u], low[v])
            elif v in on_stack:
                low[u] = min(low[u], index[v])
        if low[u] == index[u]:
            component = []
            while True:
                v = stack.pop()
                on_stack.remove(v)
                component.append(v)
                if v == u:
                    break
            components.append(component)

    for u in graph:
        if u not in index:
            visit(u)
    return components
