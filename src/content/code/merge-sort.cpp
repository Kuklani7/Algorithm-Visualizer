#include <vector>

/** Sorts a[low, high). Equal values keep their order. */
void merge_sort(std::vector<int>& a, std::vector<int>& buffer, size_t low, size_t high) {
    if (high - low < 2) return;
    size_t middle = low + (high - low) / 2;
    merge_sort(a, buffer, low, middle);
    merge_sort(a, buffer, middle, high);
    size_t i = low, j = middle;
    for (size_t k = low; k < high; k++) {
        bool take_left = j == high || (i < middle && a[i] <= a[j]);
        buffer[k] = take_left ? a[i++] : a[j++];
    }
    for (size_t k = low; k < high; k++) a[k] = buffer[k];
}

void merge_sort(std::vector<int>& a) {
    std::vector<int> buffer(a.size());
    merge_sort(a, buffer, 0, a.size());
}
