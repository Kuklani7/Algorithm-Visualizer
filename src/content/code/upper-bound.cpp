#include <vector>

/** The first index whose value is greater than target. */
size_t upper_bound(const std::vector<int>& a, int target) {
    size_t low = 0, high = a.size();
    while (low < high) {
        size_t middle = low + (high - low) / 2;
        if (a[middle] <= target) low = middle + 1;
        else high = middle;
    }
    return low;
}
