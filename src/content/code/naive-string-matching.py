def naive_search(text, pattern):
    """Return the start of every occurrence of pattern in text."""
    matches = []
    for start in range(len(text) - len(pattern) + 1):
        j = 0
        while j < len(pattern) and text[start + j] == pattern[j]:
            j += 1
        if j == len(pattern):
            matches.append(start)
    return matches
