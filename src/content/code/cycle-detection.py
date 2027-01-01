def has_directed_cycle(graph):
    WAITING, ACTIVE, FINISHED = range(3)
    state = {u: WAITING for u in graph}

    def visit(u):
        state[u] = ACTIVE
        for v in graph[u]:
            if state[v] == ACTIVE or (state[v] == WAITING and visit(v)):
                return True
        state[u] = FINISHED
        return False

    return any(state[u] == WAITING and visit(u) for u in graph)


def has_undirected_cycle(graph):
    """Expects a simple graph without parallel edges."""
    seen = set()

    def visit(u, parent):
        seen.add(u)
        for v in graph[u]:
            if v == parent:
                continue
            if v in seen or visit(v, u):
                return True
        return False

    return any(u not in seen and visit(u, None) for u in graph)
