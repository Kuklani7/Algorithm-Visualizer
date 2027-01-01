def bidirectional_bfs(graph, source, target):
    """Return the fewest edges between two vertices of an undirected graph, or None."""
    if source == target:
        return 0
    near, far = {source: 0}, {target: 0}
    near_frontier, far_frontier = [source], [target]
    while near_frontier and far_frontier:
        # Expanding the smaller frontier keeps both searches small.
        if len(near_frontier) > len(far_frontier):
            near, far = far, near
            near_frontier, far_frontier = far_frontier, near_frontier
        best = None
        next_frontier = []
        for u in near_frontier:
            for v in graph[u]:
                if v in far:
                    length = near[u] + 1 + far[v]
                    best = length if best is None else min(best, length)
                if v not in near:
                    near[v] = near[u] + 1
                    next_frontier.append(v)
        if best is not None:
            return best
        near_frontier = next_frontier
    return None
