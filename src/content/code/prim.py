import heapq


def prim(graph, start):
    """graph[u] lists (v, weight) pairs of a connected undirected graph."""
    in_tree = {start}
    heap = [(weight, start, v) for v, weight in graph[start]]
    heapq.heapify(heap)
    tree = []
    while heap and len(in_tree) < len(graph):
        weight, u, v = heapq.heappop(heap)
        if v in in_tree:
            continue
        in_tree.add(v)
        tree.append((u, v, weight))
        for w, next_weight in graph[v]:
            if w not in in_tree:
                heapq.heappush(heap, (next_weight, v, w))
    return tree
