from bisect import bisect_right


def weighted_interval_scheduling(intervals):
    """intervals holds (start, end, weight). Return the total weight and the choice."""
    jobs = sorted(intervals, key=lambda job: job[1])
    ends = [end for _, end, _ in jobs]
    # before[j] counts the jobs that end by the start of job j.
    before = [bisect_right(ends, start) for start, _, _ in jobs]
    best = [0] * (len(jobs) + 1)
    for j in range(1, len(jobs) + 1):
        take = jobs[j - 1][2] + best[before[j - 1]]
        best[j] = max(best[j - 1], take)

    chosen, j = [], len(jobs)
    while j > 0:
        if best[j] > best[j - 1]:
            chosen.append(jobs[j - 1])
            j = before[j - 1]
        else:
            j -= 1
    return best[-1], chosen[::-1]
