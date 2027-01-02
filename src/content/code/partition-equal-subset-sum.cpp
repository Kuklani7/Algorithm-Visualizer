#include <numeric>
#include <vector>

/** Tells whether positive integers can be split into two groups with equal sums. */
bool can_partition(const std::vector<int>& numbers) {
    int total = std::accumulate(numbers.begin(), numbers.end(), 0);
    if (total % 2 == 1) return false;
    int half = total / 2;
    std::vector<bool> reachable(half + 1);
    reachable[0] = true;
    for (int number : numbers) {
        // Downward, so that no number is used twice.
        for (int s = half; s >= number; s--) {
            if (reachable[s - number]) reachable[s] = true;
        }
    }
    return reachable[half];
}
