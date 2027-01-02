def z_function(s):
    """z[i] is the length of the longest common prefix of s and s[i:]. z[0] stays 0."""
    z = [0] * len(s)
    left = right = 0
    for i in range(1, len(s)):
        if i < right:
            z[i] = min(right - i, z[i - left])
        while i + z[i] < len(s) and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > right:
            left, right = i, i + z[i]
    return z


def z_search(text, pattern, separator="\0"):
    """Return the start of every occurrence. The separator must occur in neither string."""
    z = z_function(pattern + separator + text)
    offset = len(pattern) + 1
    return [i for i in range(len(text)) if z[offset + i] == len(pattern)]
