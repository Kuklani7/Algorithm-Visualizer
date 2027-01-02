#include <stdexcept>
#include <utility>
#include <vector>

class MinHeap {
public:
    /** Builds the heap in O(n). */
    explicit MinHeap(std::vector<int> values = {}) : a(std::move(values)) {
        for (size_t i = a.size() / 2; i-- > 0;) sift_down(i);
    }

    void insert(int value) {
        a.push_back(value);
        for (size_t i = a.size() - 1; i > 0 && a[i] < a[(i - 1) / 2]; i = (i - 1) / 2) {
            std::swap(a[i], a[(i - 1) / 2]);
        }
    }

    int extract_min() {
        if (a.empty()) throw std::out_of_range("The heap is empty");
        std::swap(a.front(), a.back());
        int smallest = a.back();
        a.pop_back();
        sift_down(0);
        return smallest;
    }

    size_t size() const { return a.size(); }

private:
    std::vector<int> a;

    void sift_down(size_t i) {
        while (2 * i + 1 < a.size()) {
            size_t child = 2 * i + 1;
            if (child + 1 < a.size() && a[child + 1] < a[child]) child++;
            if (a[i] <= a[child]) return;
            std::swap(a[i], a[child]);
            i = child;
        }
    }
};
