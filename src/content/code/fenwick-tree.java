/** Prefix sums of a changing array. Positions start at 1. */
class FenwickTree {
    private final long[] tree;

    FenwickTree(int[] values) {
        tree = new long[values.length + 1];
        for (int i = 1; i < tree.length; i++) {
            tree[i] += values[i - 1];
            int parent = i + (i & -i);
            if (parent < tree.length) tree[parent] += tree[i];
        }
    }

    void add(int i, long delta) {
        for (; i < tree.length; i += i & -i) tree[i] += delta;
    }

    long prefixSum(int i) {
        long sum = 0;
        for (; i > 0; i -= i & -i) sum += tree[i];
        return sum;
    }

    long rangeSum(int left, int right) {
        return prefixSum(right) - prefixSum(left - 1);
    }
}
