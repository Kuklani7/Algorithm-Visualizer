/** Number of ways to climb n steps, one or two at a time. */
long long climbing_stairs(int n) {
    long long ways = 1, next = 1;
    for (int i = 0; i < n; i++) {
        long long sum = ways + next;
        ways = next;
        next = sum;
    }
    return ways;
}
