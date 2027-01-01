def interval_scheduling(intervals):
    """Return the largest set of (start, end) intervals that do not overlap."""
    chosen = []
    last_end = float("-inf")
    for start, end in sorted(intervals, key=lambda interval: interval[1]):
        if start >= last_end:
            chosen.append((start, end))
            last_end = end
    return chosen
