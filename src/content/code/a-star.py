import heapq


def a_star(walls, start, goal):
    """Return a shortest path of (row, column) cells through a grid, or None."""

    def estimate(cell):
        return abs(cell[0] - goal[0]) + abs(cell[1] - goal[1])

    cost = {start: 0}
    previous = {}
    closed = set()
    heap = [(estimate(start), start)]
    while heap:
        _, u = heapq.heappop(heap)
        if u == goal:
            path = [u]
            while u in previous:
                u = previous[u]
                path.append(u)
            return path[::-1]
        if u in closed:
            continue
        closed.add(u)
        for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            r, c = v = (u[0] + dr, u[1] + dc)
            if not (0 <= r < len(walls) and 0 <= c < len(walls[0])) or walls[r][c]:
                continue
            if cost[u] + 1 < cost.get(v, float("inf")):
                cost[v] = cost[u] + 1
                previous[v] = u
                heapq.heappush(heap, (cost[v] + estimate(v), v))
    return None
