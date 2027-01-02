#include <random>
#include <utility>
#include <vector>

/** Sorts a[low..high]. */
void quick_sort(std::vector<int>& a, int low, int high) {
    static std::mt19937 random{std::random_device{}()};
    while (low < high) {
        // A random pivot makes the quadratic case unlikely for every input.
        int pivot = a[std::uniform_int_distribution<int>(low, high)(random)];
        int i = low, j = high;
        while (i <= j) {
            while (a[i] < pivot) i++;
            while (a[j] > pivot) j--;
            if (i <= j) std::swap(a[i++], a[j--]);
        }
        // Recurse into the smaller part, which limits the depth to O(log n).
        if (j - low < high - i) {
            quick_sort(a, low, j);
            low = i;
        } else {
            quick_sort(a, i, high);
            high = j;
        }
    }
}

void quick_sort(std::vector<int>& a) { quick_sort(a, 0, static_cast<int>(a.size()) - 1); }
