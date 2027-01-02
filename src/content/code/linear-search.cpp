#include <vector>

/** The index of the first occurrence, or -1. */
int linear_search(const std::vector<int>& a, int target) {
    for (size_t i = 0; i < a.size(); i++) {
        if (a[i] == target) return i;
    }
    return -1;
}
