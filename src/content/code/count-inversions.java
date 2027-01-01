class CountInversions {
    /** Number of pairs that are out of order. Sorts the array. */
    static long count(int[] a) {
        return count(a, new int[a.length], 0, a.length - 1);
    }

    private static long count(int[] a, int[] buffer, int lo, int hi) {
        if (lo >= hi) return 0;
        int mid = lo + (hi - lo) / 2;
        long inversions = count(a, buffer, lo, mid) + count(a, buffer, mid + 1, hi);
        System.arraycopy(a, lo, buffer, lo, hi - lo + 1);
        int i = lo;
        int j = mid + 1;
        for (int k = lo; k <= hi; k++) {
            if (j > hi || (i <= mid && buffer[i] <= buffer[j])) {
                a[k] = buffer[i++];
            } else {
                a[k] = buffer[j++];
                inversions += mid - i + 1; // Everything left in the first half is larger.
            }
        }
        return inversions;
    }
}
