import heapq


def interval_partitioning(intervals):
    """Assign (start, end) intervals to the fewest rooms."""
    rooms = []
    free = []  # (time the room becomes free, room index)
    for start, end in sorted(intervals):
        if free and free[0][0] <= start:
            _, room = heapq.heappop(free)
        else:
            room = len(rooms)
            rooms.append([])
        rooms[room].append((start, end))
        heapq.heappush(free, (end, room))
    return rooms
