#include <algorithm>
#include <utility>
#include <vector>

/** The best value and the indices of the chosen items. */
std::pair<int, std::vector<int>> knapsack(const std::vector<int>& weights,
                                          const std::vector<int>& values, int capacity) {
    int n = weights.size();
    std::vector best(n + 1, std::vector<int>(capacity + 1));
    for (int i = 1; i <= n; i++) {
        for (int w = 0; w <= capacity; w++) {
            best[i][w] = best[i - 1][w];
            if (weights[i - 1] <= w) {
                best[i][w] = std::max(best[i][w], values[i - 1] + best[i - 1][w - weights[i - 1]]);
            }
        }
    }
    std::vector<int> chosen;
    for (int i = n, w = capacity; i > 0; i--) {
        if (best[i][w] == best[i - 1][w]) continue;
        chosen.push_back(i - 1);
        w -= weights[i - 1];
    }
    std::reverse(chosen.begin(), chosen.end());
    return {best[n][capacity], chosen};
}
