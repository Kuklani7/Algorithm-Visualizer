/** Number of pairs i < j with a[i] > a[j]. */
export function countInversions(a: readonly number[]): number {
  const sort = (part: readonly number[]): [number[], number] => {
    if (part.length <= 1) return [[...part], 0];
    const middle = part.length >> 1;
    const [left, inLeft] = sort(part.slice(0, middle));
    const [right, inRight] = sort(part.slice(middle));
    const merged: number[] = [];
    let count = inLeft + inRight;
    let i = 0;
    for (const value of right) {
      while (i < left.length && left[i] <= value) merged.push(left[i++]);
      count += left.length - i; // These are all larger than value.
      merged.push(value);
    }
    return [[...merged, ...left.slice(i)], count];
  };
  return sort(a)[1];
}
