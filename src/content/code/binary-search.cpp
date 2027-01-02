#include <vector>

/** An index of target in a sorted array, or -1. */
int binary_search(const std::vector<int>& a, int target) {
    int low = 0, high = static_cast<int>(a.size()) - 1;
    while (low <= high) {
        int middle = low + (high - low) / 2;
        if (a[middle] == target) return middle;
        if (a[middle] < target) low = middle + 1;
        else high = middle - 1;
    }
    return -1;
}
