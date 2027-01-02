def boruvka(n, edges):
    """edges holds (weight, u, v). Return the edges of a minimum spanning forest."""
    parent = list(range(n))

    def find(v):
        while parent[v] != v:
            parent[v] = parent[parent[v]]
            v = parent[v]
        return v

    forest = []
    while True:
        cheapest = {}
        for edge in edges:
            _, u, v = edge
            a, b = find(u), find(v)
            if a == b:
                continue
            for root in (a, b):
                # Comparing whole tuples breaks ties the same way everywhere.
                if root not in cheapest or edge < cheapest[root]:
                    cheapest[root] = edge
        if not cheapest:
            return forest
        for edge in cheapest.values():
            a, b = find(edge[1]), find(edge[2])
            if a != b:  # Both ends may have chosen this edge.
                parent[a] = b
                forest.append(edge)
