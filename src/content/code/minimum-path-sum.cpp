#include <algorithm>
#include <climits>
#include <vector>

/** The cheapest path from the top left to the bottom right, moving right or down. */
long long minimum_path_sum(const std::vector<std::vector<int>>& grid) {
    std::vector<long long> cost(grid[0].size(), LLONG_MAX);
    cost[0] = 0;
    for (const auto& row : grid) {
        for (size_t c = 0; c < row.size(); c++) {
            if (c > 0) cost[c] = std::min(cost[c], cost[c - 1]);
            cost[c] += row[c];
        }
    }
    return cost.back();
}
