#include <algorithm>
#include <string>
#include <vector>

std::string longest_palindromic_subsequence(const std::string& s) {
    int n = s.size();
    // best[i][j] covers s[i] to s[j - 1].
    std::vector best(n + 1, std::vector<int>(n + 1));
    for (int i = n - 1; i >= 0; i--) {
        best[i][i + 1] = 1;
        for (int j = i + 2; j <= n; j++) {
            best[i][j] = s[i] == s[j - 1] ? 2 + best[i + 1][j - 1]
                                          : std::max(best[i + 1][j], best[i][j - 1]);
        }
    }
    std::string left, middle;
    for (int i = 0, j = n; i < j;) {
        if (j - i == 1) {
            middle = s[i];
            break;
        }
        if (s[i] == s[j - 1]) {
            left += s[i];
            i++;
            j--;
        } else if (best[i + 1][j] >= best[i][j - 1]) {
            i++;
        } else {
            j--;
        }
    }
    return left + middle + std::string(left.rbegin(), left.rend());
}
