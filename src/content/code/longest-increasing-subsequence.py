def longest_increasing_subsequence(a):
    """Return one longest strictly increasing subsequence."""
    if not a:
        return []
    length = [1] * len(a)
    previous = [-1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i] and length[j] + 1 > length[i]:
                length[i] = length[j] + 1
                previous[i] = j

    at = max(range(len(a)), key=lambda i: length[i])
    result = []
    while at != -1:
        result.append(a[at])
        at = previous[at]
    return result[::-1]
