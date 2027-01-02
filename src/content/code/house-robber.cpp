#include <algorithm>
#include <vector>

/** The largest sum without two neighboring values. */
int house_robber(const std::vector<int>& values) {
    int without_last = 0, best = 0;
    for (int value : values) {
        int next = std::max(best, without_last + value);
        without_last = best;
        best = next;
    }
    return best;
}
