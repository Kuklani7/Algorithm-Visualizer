#include <algorithm>
#include <vector>

/** Returns a sorted copy. The range from smallest to largest value should be small. */
std::vector<int> counting_sort(const std::vector<int>& a) {
    if (a.empty()) return {};
    auto [smallest, largest] = std::minmax_element(a.begin(), a.end());
    std::vector<int> position(*largest - *smallest + 1);
    for (int x : a) position[x - *smallest]++;
    for (size_t v = 1; v < position.size(); v++) position[v] += position[v - 1];
    std::vector<int> sorted(a.size());
    // From right to left, so that equal values keep their order.
    for (size_t i = a.size(); i-- > 0;) sorted[--position[a[i] - *smallest]] = a[i];
    return sorted;
}
