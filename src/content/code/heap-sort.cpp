#include <utility>
#include <vector>

void sift_down(std::vector<int>& a, size_t i, size_t size) {
    while (2 * i + 1 < size) {
        size_t child = 2 * i + 1;
        if (child + 1 < size && a[child + 1] > a[child]) child++;
        if (a[child] <= a[i]) return;
        std::swap(a[i], a[child]);
        i = child;
    }
}

void heap_sort(std::vector<int>& a) {
    for (size_t i = a.size() / 2; i-- > 0;) sift_down(a, i, a.size());
    for (size_t end = a.size(); end > 1; end--) {
        std::swap(a[0], a[end - 1]);
        sift_down(a, 0, end - 1);
    }
}
