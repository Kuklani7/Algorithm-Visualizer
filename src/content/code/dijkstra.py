import heapq


def dijkstra(graph, source):
    """graph[u] lists (v, weight) pairs with nonnegative weights."""
    distance = {source: 0}
    previous = {}
    heap = [(0, source)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > distance[u]:
            continue  # Stale entry: u was finalized with a smaller distance.
        for v, weight in graph[u]:
            candidate = d + weight
            if candidate < distance.get(v, float("inf")):
                distance[v] = candidate
                previous[v] = u
                heapq.heappush(heap, (candidate, v))
    return distance, previous
