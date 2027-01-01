class ClimbingStairs {
    /** Ways to climb n stairs in steps of 1 or 2. */
    static long count(int n) {
        long[] ways = new long[Math.max(2, n + 1)];
        ways[0] = 1;
        ways[1] = 1;
        for (int i = 2; i <= n; i++) ways[i] = ways[i - 1] + ways[i - 2];
        return ways[n];
    }
}
