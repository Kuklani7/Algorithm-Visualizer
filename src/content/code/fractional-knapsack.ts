type Item = { weight: number; value: number };

/** The best value when items can be divided. Weights are positive. */
export function fractionalKnapsack(items: readonly Item[], capacity: number): number {
  let total = 0;
  for (const { weight, value } of [...items].sort(
    (a, b) => b.value / b.weight - a.value / a.weight,
  )) {
    const taken = Math.min(weight, capacity);
    total += (value * taken) / weight;
    capacity -= taken;
  }
  return total;
}
