#include <algorithm>
#include <string>
#include <vector>

std::string longest_common_subsequence(const std::string& x, const std::string& y) {
    std::vector best(x.size() + 1, std::vector<int>(y.size() + 1));
    for (size_t i = 1; i <= x.size(); i++) {
        for (size_t j = 1; j <= y.size(); j++) {
            best[i][j] = x[i - 1] == y[j - 1] ? best[i - 1][j - 1] + 1
                                              : std::max(best[i - 1][j], best[i][j - 1]);
        }
    }
    std::string common;
    for (size_t i = x.size(), j = y.size(); i > 0 && j > 0;) {
        if (x[i - 1] == y[j - 1]) {
            common += x[i - 1];
            i--;
            j--;
        } else if (best[i - 1][j] >= best[i][j - 1]) {
            i--;
        } else {
            j--;
        }
    }
    std::reverse(common.begin(), common.end());
    return common;
}
