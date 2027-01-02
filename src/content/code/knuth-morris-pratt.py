def borders(pattern):
    """border[i] is the longest proper prefix of pattern[:i + 1] that is also its suffix."""
    border = [0] * len(pattern)
    length = 0
    for i in range(1, len(pattern)):
        while length > 0 and pattern[i] != pattern[length]:
            length = border[length - 1]
        if pattern[i] == pattern[length]:
            length += 1
        border[i] = length
    return border


def kmp_search(text, pattern):
    """Return the start of every occurrence of a nonempty pattern in text."""
    border = borders(pattern)
    matches = []
    matched = 0
    for i, character in enumerate(text):
        while matched > 0 and character != pattern[matched]:
            matched = border[matched - 1]
        if character == pattern[matched]:
            matched += 1
        if matched == len(pattern):
            matches.append(i - matched + 1)
            matched = border[matched - 1]  # Continue, so that overlaps are found.
    return matches
