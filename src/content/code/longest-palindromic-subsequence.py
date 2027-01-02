def longest_palindromic_subsequence(s):
    n = len(s)
    best = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        best[i][i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                best[i][j] = 2 + (best[i + 1][j - 1] if i + 1 <= j - 1 else 0)
            else:
                best[i][j] = max(best[i + 1][j], best[i][j - 1])

    left, middle, i, j = "", "", 0, n - 1
    while i <= j:
        if i == j:
            middle = s[i]
            break
        if s[i] == s[j]:
            left += s[i]
            i, j = i + 1, j - 1
        elif best[i + 1][j] >= best[i][j - 1]:
            i += 1
        else:
            j -= 1
    return left + middle + left[::-1]
