import java.util.function.IntBinaryOperator;

/** Range queries for any associative operation, such as Math::min or Integer::sum. */
class SegmentTree {
    private final int n;
    private final int[] tree;
    private final IntBinaryOperator combine;
    private final int neutral;

    SegmentTree(int[] values, IntBinaryOperator combine, int neutral) {
        n = values.length;
        tree = new int[4 * n];
        this.combine = combine;
        this.neutral = neutral;
        build(1, 0, n - 1, values);
    }

    /** Combines the values from left to right, both included. */
    int query(int left, int right) {
        return query(1, 0, n - 1, left, right);
    }

    void update(int index, int value) {
        update(1, 0, n - 1, index, value);
    }

    private void build(int v, int low, int high, int[] values) {
        if (low == high) {
            tree[v] = values[low];
            return;
        }
        int middle = (low + high) / 2;
        build(2 * v, low, middle, values);
        build(2 * v + 1, middle + 1, high, values);
        tree[v] = combine.applyAsInt(tree[2 * v], tree[2 * v + 1]);
    }

    private int query(int v, int low, int high, int left, int right) {
        if (right < low || high < left) return neutral;
        if (left <= low && high <= right) return tree[v];
        int middle = (low + high) / 2;
        return combine.applyAsInt(
            query(2 * v, low, middle, left, right), query(2 * v + 1, middle + 1, high, left, right));
    }

    private void update(int v, int low, int high, int index, int value) {
        if (low == high) {
            tree[v] = value;
            return;
        }
        int middle = (low + high) / 2;
        if (index <= middle) update(2 * v, low, middle, index, value);
        else update(2 * v + 1, middle + 1, high, index, value);
        tree[v] = combine.applyAsInt(tree[2 * v], tree[2 * v + 1]);
    }
}
