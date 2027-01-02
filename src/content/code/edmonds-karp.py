from collections import deque


def edmonds_karp(n, edges, source, sink):
    """edges holds (u, v, capacity). Return the maximum flow and one side of a minimum cut."""
    # Edge i and its reverse i ^ 1 are stored next to each other.
    to, residual, graph = [], [], [[] for _ in range(n)]
    for u, v, capacity in edges:
        graph[u].append(len(to))
        to.append(v)
        residual.append(capacity)
        graph[v].append(len(to))
        to.append(u)
        residual.append(0)

    flow = 0
    while True:
        incoming = {source: None}
        queue = deque([source])
        while queue and sink not in incoming:
            for i in graph[queue.popleft()]:
                if residual[i] > 0 and to[i] not in incoming:
                    incoming[to[i]] = i
                    queue.append(to[i])
        if sink not in incoming:
            return flow, set(incoming)

        path, v = [], sink
        while v != source:
            path.append(incoming[v])
            v = to[incoming[v] ^ 1]
        bottleneck = min(residual[i] for i in path)
        for i in path:
            residual[i] -= bottleneck
            residual[i ^ 1] += bottleneck
        flow += bottleneck
