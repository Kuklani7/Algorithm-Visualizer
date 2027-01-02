#include <algorithm>
#include <climits>
#include <vector>

/** The largest sum of a connected, nonempty part of a[low..high]. */
long long maximum_subarray(const std::vector<int>& a, int low, int high) {
    if (low == high) return a[low];
    int middle = low + (high - low) / 2;
    long long left = LLONG_MIN, right = LLONG_MIN, sum = 0;
    for (int i = middle; i >= low; i--) left = std::max(left, sum += a[i]);
    sum = 0;
    for (int i = middle + 1; i <= high; i++) right = std::max(right, sum += a[i]);
    return std::max({maximum_subarray(a, low, middle), maximum_subarray(a, middle + 1, high),
                     left + right});  // The last one crosses the middle.
}
