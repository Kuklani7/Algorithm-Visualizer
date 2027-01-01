class Fibonacci {
    /** Top down: each value is computed once and then looked up. */
    static long memoized(int n) {
        return memoized(n, new long[n + 1]);
    }

    private static long memoized(int n, long[] cache) {
        if (n < 2) return n;
        if (cache[n] == 0) cache[n] = memoized(n - 1, cache) + memoized(n - 2, cache);
        return cache[n];
    }

    /** Bottom up, keeping only the last two values. */
    static long iterative(int n) {
        long a = 0;
        long b = 1;
        for (int i = 0; i < n; i++) {
            long next = a + b;
            a = b;
            b = next;
        }
        return a;
    }
}
