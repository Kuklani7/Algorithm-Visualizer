/** The best value and the indices of the items used. Items may repeat. */
export function unboundedKnapsack(weights: number[], values: number[], capacity: number) {
  const best = Array<number>(capacity + 1).fill(0);
  const choice = Array<number>(capacity + 1).fill(-1);
  for (let w = 1; w <= capacity; w++) {
    weights.forEach((weight, i) => {
      if (weight <= w && values[i] + best[w - weight] > best[w]) {
        best[w] = values[i] + best[w - weight];
        choice[w] = i;
      }
    });
  }
  const items: number[] = [];
  for (let w = capacity; choice[w] !== -1; w -= weights[choice[w]]) items.push(choice[w]);
  return { value: best[capacity], items };
}
