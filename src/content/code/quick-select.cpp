#include <random>
#include <utility>
#include <vector>

/** The k-th smallest value, counted from 1. */
int quick_select(std::vector<int> a, int k) {
    std::mt19937 random{std::random_device{}()};
    int low = 0, high = static_cast<int>(a.size()) - 1;
    while (low < high) {
        int pivot = a[std::uniform_int_distribution<int>(low, high)(random)];
        int i = low, j = high;
        while (i <= j) {
            while (a[i] < pivot) i++;
            while (a[j] > pivot) j--;
            if (i <= j) std::swap(a[i++], a[j--]);
        }
        if (k - 1 <= j) high = j;
        else if (k - 1 >= i) low = i;
        else break;  // Everything between j and i equals the pivot.
    }
    return a[k - 1];
}
