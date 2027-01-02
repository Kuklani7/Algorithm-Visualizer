/** Returns a sorted copy of nonnegative whole numbers. */
export function radixSort(a: readonly number[]): number[] {
  const largest = Math.max(0, ...a);
  let values = [...a];
  for (let place = 1; place <= largest; place *= 10) {
    const buckets: number[][] = Array.from({ length: 10 }, () => []);
    for (const x of values) buckets[Math.floor(x / place) % 10].push(x);
    values = buckets.flat(); // Stable, so earlier digits stay in order.
  }
  return values;
}
