#include <utility>
#include <vector>

void bubble_sort(std::vector<int>& a) {
    for (size_t end = a.size(); end > 1;) {
        size_t last_swap = 0;
        for (size_t j = 1; j < end; j++) {
            if (a[j - 1] > a[j]) {
                std::swap(a[j - 1], a[j]);
                last_swap = j;
            }
        }
        end = last_swap;  // Everything from the last swap on is in place.
    }
}
