#include <algorithm>
#include <cmath>
#include <vector>

/** An index of target in a sorted array, or -1. */
int jump_search(const std::vector<int>& a, int target) {
    size_t block = std::max(1.0, std::sqrt(a.size()));
    size_t start = 0;
    while (start + block < a.size() && a[start + block - 1] < target) start += block;
    for (size_t i = start; i < std::min(start + block, a.size()); i++) {
        if (a[i] == target) return i;
    }
    return -1;
}
