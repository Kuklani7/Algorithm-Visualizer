def maximum_matching(neighbors, right_size):
    """neighbors[u] lists the right vertices that left vertex u can be matched with."""
    partner = [None] * right_size

    def find_partner(u, visited):
        for v in neighbors[u]:
            if v in visited:
                continue
            visited.add(v)
            # Take v if it is free, or if its current partner can move elsewhere.
            if partner[v] is None or find_partner(partner[v], visited):
                partner[v] = u
                return True
        return False

    for u in range(len(neighbors)):
        find_partner(u, set())
    return [(u, v) for v, u in enumerate(partner) if u is not None]
