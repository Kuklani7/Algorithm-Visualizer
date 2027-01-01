class MaximumSubarray {
    /** Largest sum of a nonempty contiguous part of a nonempty array. */
    static long maximum(int[] a) {
        return maximum(a, 0, a.length - 1);
    }

    private static long maximum(int[] a, int lo, int hi) {
        if (lo == hi) return a[lo];
        int mid = lo + (hi - lo) / 2;
        long left = maximum(a, lo, mid);
        long right = maximum(a, mid + 1, hi);
        long crossing = bestSum(a, mid, lo, -1) + bestSum(a, mid + 1, hi, 1);
        return Math.max(crossing, Math.max(left, right));
    }

    /** Best sum that starts at one index and extends towards another. */
    private static long bestSum(int[] a, int from, int to, int direction) {
        long best = Long.MIN_VALUE;
        long sum = 0;
        for (int i = from; i != to + direction; i += direction) {
            sum += a[i];
            best = Math.max(best, sum);
        }
        return best;
    }
}
