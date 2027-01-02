#include <functional>
#include <utility>
#include <vector>

/** Range queries for any associative operation, such as std::plus or a minimum. */
class SegmentTree {
public:
    using Combine = std::function<int(int, int)>;

    SegmentTree(const std::vector<int>& values, Combine combine, int neutral)
        : n(values.size()), tree(4 * values.size()), combine(std::move(combine)), neutral(neutral) {
        build(1, 0, n - 1, values);
    }

    /** Combines the values from left to right, both included. */
    int query(int left, int right) const { return query(1, 0, n - 1, left, right); }
    void update(int index, int value) { update(1, 0, n - 1, index, value); }

private:
    int n;
    std::vector<int> tree;
    Combine combine;
    int neutral;

    void build(int v, int low, int high, const std::vector<int>& values) {
        if (low == high) {
            tree[v] = values[low];
            return;
        }
        int middle = (low + high) / 2;
        build(2 * v, low, middle, values);
        build(2 * v + 1, middle + 1, high, values);
        tree[v] = combine(tree[2 * v], tree[2 * v + 1]);
    }

    int query(int v, int low, int high, int left, int right) const {
        if (right < low || high < left) return neutral;
        if (left <= low && high <= right) return tree[v];
        int middle = (low + high) / 2;
        return combine(query(2 * v, low, middle, left, right),
                       query(2 * v + 1, middle + 1, high, left, right));
    }

    void update(int v, int low, int high, int index, int value) {
        if (low == high) {
            tree[v] = value;
            return;
        }
        int middle = (low + high) / 2;
        if (index <= middle) update(2 * v, low, middle, index, value);
        else update(2 * v + 1, middle + 1, high, index, value);
        tree[v] = combine(tree[2 * v], tree[2 * v + 1]);
    }
};
