#include <utility>
#include <vector>

void selection_sort(std::vector<int>& a) {
    for (size_t i = 0; i + 1 < a.size(); i++) {
        size_t smallest = i;
        for (size_t j = i + 1; j < a.size(); j++) {
            if (a[j] < a[smallest]) smallest = j;
        }
        std::swap(a[i], a[smallest]);
    }
}
