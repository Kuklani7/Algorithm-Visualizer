def kruskal(vertices, edges):
    """edges holds (weight, u, v). Return the edges of a minimum spanning forest."""
    parent = {v: v for v in vertices}

    def find(v):
        while parent[v] != v:
            parent[v] = parent[parent[v]]
            v = parent[v]
        return v

    tree = []
    for weight, u, v in sorted(edges):
        root_u, root_v = find(u), find(v)
        if root_u != root_v:
            parent[root_u] = root_v
            tree.append((weight, u, v))
    return tree
