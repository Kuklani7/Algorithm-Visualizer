def connected_components(graph):
    """Return the components of an undirected graph as lists of vertices."""
    components = []
    seen = set()
    for start in graph:
        if start in seen:
            continue
        seen.add(start)
        component = [start]
        for u in component:  # The list grows while it is being read, like a queue.
            for v in graph[u]:
                if v not in seen:
                    seen.add(v)
                    component.append(v)
        components.append(component)
    return components
