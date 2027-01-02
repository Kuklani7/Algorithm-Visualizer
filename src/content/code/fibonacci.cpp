#include <vector>

long long fibonacci(int n) {
    long long previous = 0, current = 1;
    for (int i = 0; i < n; i++) {
        long long next = previous + current;
        previous = current;
        current = next;
    }
    return previous;
}

/** Recursion that stores every result. memo needs n + 1 entries of -1. */
long long fibonacci_memo(int n, std::vector<long long>& memo) {
    if (n <= 1) return n;
    if (memo[n] == -1) memo[n] = fibonacci_memo(n - 1, memo) + fibonacci_memo(n - 2, memo);
    return memo[n];
}
