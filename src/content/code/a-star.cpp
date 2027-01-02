#include <algorithm>
#include <climits>
#include <cstdlib>
#include <functional>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>

using Cell = std::pair<int, int>;  // Row, column.

/** Shortest path on a grid with four directions. Empty if there is none. */
std::vector<Cell> a_star(const std::vector<std::vector<bool>>& walls, Cell start, Cell goal) {
    int rows = walls.size(), columns = walls[0].size();
    auto estimate = [&](int r, int c) { return std::abs(r - goal.first) + std::abs(c - goal.second); };
    std::vector cost(rows, std::vector<int>(columns, INT_MAX));
    std::vector previous(rows, std::vector<Cell>(columns, {-1, -1}));
    using Entry = std::tuple<int, int, int, int>;  // Estimated total, cost, row, column.
    std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> open;
    cost[start.first][start.second] = 0;
    open.push({estimate(start.first, start.second), 0, start.first, start.second});
    while (!open.empty()) {
        auto [total, g, r, c] = open.top();
        open.pop();
        if (g > cost[r][c]) continue;  // Stale entry.
        if (Cell{r, c} == goal) {
            std::vector<Cell> path;
            for (Cell at = goal; at.first != -1; at = previous[at.first][at.second]) path.push_back(at);
            std::reverse(path.begin(), path.end());
            return path;
        }
        for (auto [dr, dc] : {Cell{-1, 0}, {0, 1}, {1, 0}, {0, -1}}) {
            int nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= columns || walls[nr][nc]) continue;
            if (g + 1 >= cost[nr][nc]) continue;
            cost[nr][nc] = g + 1;
            previous[nr][nc] = {r, c};
            open.push({g + 1 + estimate(nr, nc), g + 1, nr, nc});
        }
    }
    return {};
}
