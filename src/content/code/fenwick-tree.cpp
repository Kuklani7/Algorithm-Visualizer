#include <vector>

/** Prefix sums of a changing array. Positions start at 1. */
class FenwickTree {
public:
    explicit FenwickTree(const std::vector<int>& values) : tree(values.size() + 1) {
        for (size_t i = 1; i < tree.size(); i++) {
            tree[i] += values[i - 1];
            size_t parent = i + (i & -i);
            if (parent < tree.size()) tree[parent] += tree[i];
        }
    }

    void add(size_t i, long long delta) {
        for (; i < tree.size(); i += i & -i) tree[i] += delta;
    }

    long long prefix_sum(size_t i) const {
        long long sum = 0;
        for (; i > 0; i -= i & -i) sum += tree[i];
        return sum;
    }

    long long range_sum(size_t left, size_t right) const {
        return prefix_sum(right) - prefix_sum(left - 1);
    }

private:
    std::vector<long long> tree;
};
