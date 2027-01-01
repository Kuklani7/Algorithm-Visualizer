from functools import cache


@cache
def fibonacci_memo(n):
    """Top down: each value is computed once and then looked up."""
    return n if n < 2 else fibonacci_memo(n - 1) + fibonacci_memo(n - 2)


def fibonacci(n):
    """Bottom up, keeping only the last two values."""
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
