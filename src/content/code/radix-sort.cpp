#include <algorithm>
#include <array>
#include <vector>

/** For nonnegative values. */
void radix_sort(std::vector<int>& a) {
    if (a.empty()) return;
    int largest = *std::max_element(a.begin(), a.end());
    for (long long place = 1; place <= largest; place *= 10) {
        std::array<std::vector<int>, 10> buckets;
        for (int x : a) buckets[x / place % 10].push_back(x);
        a.clear();
        for (const auto& bucket : buckets) a.insert(a.end(), bucket.begin(), bucket.end());
    }
}
