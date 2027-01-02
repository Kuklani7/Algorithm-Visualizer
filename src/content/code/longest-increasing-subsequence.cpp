#include <algorithm>
#include <vector>

/** O(n log n): keeps the smallest possible last value for every length. */
std::vector<int> longest_increasing_subsequence(const std::vector<int>& a) {
    std::vector<int> last;  // Index of the last element of the best sequence per length.
    std::vector<int> previous(a.size(), -1);
    for (size_t i = 0; i < a.size(); i++) {
        auto at = std::lower_bound(last.begin(), last.end(), a[i],
                                   [&](int index, int value) { return a[index] < value; });
        if (at != last.begin()) previous[i] = *(at - 1);
        if (at == last.end()) last.push_back(i);
        else *at = i;
    }
    std::vector<int> sequence;
    for (int i = last.empty() ? -1 : last.back(); i != -1; i = previous[i]) sequence.push_back(a[i]);
    std::reverse(sequence.begin(), sequence.end());
    return sequence;
}
