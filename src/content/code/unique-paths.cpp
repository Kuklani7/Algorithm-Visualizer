#include <vector>

/** Number of paths from the top left to the bottom right, moving right or down. */
long long unique_paths(const std::vector<std::vector<bool>>& walls) {
    std::vector<long long> paths(walls[0].size());
    paths[0] = 1;
    for (const auto& row : walls) {
        for (size_t c = 0; c < row.size(); c++) {
            if (row[c]) paths[c] = 0;
            else if (c > 0) paths[c] += paths[c - 1];
        }
    }
    return paths.back();
}
