#include <climits>
#include <string>
#include <utility>
#include <vector>

std::string order(const std::vector<std::vector<int>>& split, int i, int j) {
    if (i == j) return "A" + std::to_string(i + 1);
    int k = split[i][j];
    return "(" + order(split, i, k) + " " + order(split, k + 1, j) + ")";
}

/** Matrix i has p[i] rows and p[i + 1] columns. Returns the lowest cost and the order. */
std::pair<long long, std::string> matrix_chain(const std::vector<int>& p) {
    int n = static_cast<int>(p.size()) - 1;
    std::vector cost(n, std::vector<long long>(n));
    std::vector split(n, std::vector<int>(n));
    for (int length = 2; length <= n; length++) {
        for (int i = 0; i + length <= n; i++) {
            int j = i + length - 1;
            cost[i][j] = LLONG_MAX;
            for (int k = i; k < j; k++) {
                long long total = cost[i][k] + cost[k + 1][j] + 1LL * p[i] * p[k + 1] * p[j + 1];
                if (total < cost[i][j]) {
                    cost[i][j] = total;
                    split[i][j] = k;
                }
            }
        }
    }
    return {cost[0][n - 1], order(split, 0, n - 1)};
}
