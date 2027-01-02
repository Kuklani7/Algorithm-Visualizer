#include <algorithm>
#include <vector>

/** Number of pairs i < j with a[i] > a[j]. Sorts a. */
long long count_inversions(std::vector<int>& a) {
    if (a.size() < 2) return 0;
    std::vector<int> left(a.begin(), a.begin() + a.size() / 2);
    std::vector<int> right(a.begin() + a.size() / 2, a.end());
    long long count = count_inversions(left) + count_inversions(right);
    size_t i = 0, k = 0;
    for (int value : right) {
        while (i < left.size() && left[i] <= value) a[k++] = left[i++];
        count += left.size() - i;  // These are all larger than value.
        a[k++] = value;
    }
    std::copy(left.begin() + i, left.end(), a.begin() + k);
    return count;
}
