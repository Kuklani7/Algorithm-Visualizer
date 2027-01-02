#include <algorithm>
#include <numeric>
#include <string>
#include <vector>

/** Fewest insertions, deletions and replacements that turn x into y. */
int edit_distance(const std::string& x, const std::string& y) {
    std::vector<int> row(y.size() + 1);
    std::iota(row.begin(), row.end(), 0);
    for (size_t i = 1; i <= x.size(); i++) {
        int diagonal = row[0];
        row[0] = i;
        for (size_t j = 1; j <= y.size(); j++) {
            int above = row[j];
            row[j] = x[i - 1] == y[j - 1] ? diagonal : 1 + std::min({diagonal, above, row[j - 1]});
            diagonal = above;
        }
    }
    return row[y.size()];
}
