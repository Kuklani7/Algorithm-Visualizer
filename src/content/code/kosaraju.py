def kosaraju(graph):
    """Return the strongly connected components of a directed graph."""
    finished = []
    seen = set()

    def visit(g, u, output):
        seen.add(u)
        for v in g[u]:
            if v not in seen:
                visit(g, v, output)
        output.append(u)

    for u in graph:
        if u not in seen:
            visit(graph, u, finished)

    transpose = {u: [] for u in graph}
    for u in graph:
        for v in graph[u]:
            transpose[v].append(u)

    seen.clear()
    components = []
    for u in reversed(finished):
        if u not in seen:
            component = []
            visit(transpose, u, component)
            components.append(component)
    return components
