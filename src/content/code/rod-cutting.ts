/** prices[i] is the price of a piece of length i + 1. */
export function cutRod(prices: readonly number[]) {
  const n = prices.length;
  const best = [0];
  const first = [0];
  for (let length = 1; length <= n; length++) {
    best[length] = -Infinity;
    for (let piece = 1; piece <= length; piece++) {
      const total = prices[piece - 1] + best[length - piece];
      if (total > best[length]) {
        best[length] = total;
        first[length] = piece;
      }
    }
  }
  const pieces: number[] = [];
  for (let length = n; length > 0; length -= first[length]) pieces.push(first[length]);
  return { price: best[n], pieces };
}
