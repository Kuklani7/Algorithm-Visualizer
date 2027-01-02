export function fibonacci(n: number): number {
  let [previous, current] = [0, 1];
  for (let i = 0; i < n; i++) [previous, current] = [current, previous + current];
  return previous;
}

/** Recursion that stores every result, so each value is computed once. */
export function fibonacciMemo(n: number, memo = new Map<number, number>()): number {
  if (n <= 1) return n;
  const known = memo.get(n);
  if (known !== undefined) return known;
  const value = fibonacciMemo(n - 1, memo) + fibonacciMemo(n - 2, memo);
  memo.set(n, value);
  return value;
}
