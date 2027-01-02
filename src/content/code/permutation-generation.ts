export function permutations<T>(items: readonly T[]): T[][] {
  const result: T[][] = [];
  const order: T[] = [];
  const used = items.map(() => false);
  const fill = () => {
    if (order.length === items.length) {
      result.push([...order]);
      return;
    }
    items.forEach((item, i) => {
      if (used[i]) return;
      used[i] = true;
      order.push(item);
      fill();
      order.pop();
      used[i] = false;
    });
  };
  fill();
  return result;
}
