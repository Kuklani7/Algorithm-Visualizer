def minimize_lateness(jobs):
    """jobs holds (duration, deadline). Return the schedule and its maximum lateness."""
    time = 0
    schedule = []
    max_lateness = float("-inf")
    for duration, deadline in sorted(jobs, key=lambda job: job[1]):
        start, time = time, time + duration
        schedule.append((start, time, deadline))
        max_lateness = max(max_lateness, time - deadline)
    return schedule, max_lateness
