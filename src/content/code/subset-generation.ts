export function subsets<T>(items: readonly T[]): T[][] {
  const result: T[][] = [];
  const chosen: T[] = [];
  const decide = (i: number) => {
    if (i === items.length) {
      result.push([...chosen]);
      return;
    }
    chosen.push(items[i]);
    decide(i + 1);
    chosen.pop();
    decide(i + 1);
  };
  decide(0);
  return result;
}
