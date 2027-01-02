/** Range queries for any associative operation, such as Math.min or addition. */
export class SegmentTree<T> {
  #tree: T[] = [];
  #n: number;

  constructor(
    values: readonly T[],
    private combine: (a: T, b: T) => T,
    private neutral: T,
  ) {
    this.#n = values.length;
    this.#build(1, 0, this.#n - 1, values);
  }

  /** Combines the values from left to right, both included. */
  query(left: number, right: number, v = 1, low = 0, high = this.#n - 1): T {
    if (right < low || high < left) return this.neutral;
    if (left <= low && high <= right) return this.#tree[v];
    const middle = (low + high) >> 1;
    return this.combine(
      this.query(left, right, 2 * v, low, middle),
      this.query(left, right, 2 * v + 1, middle + 1, high),
    );
  }

  update(index: number, value: T, v = 1, low = 0, high = this.#n - 1): void {
    if (low === high) {
      this.#tree[v] = value;
      return;
    }
    const middle = (low + high) >> 1;
    if (index <= middle) this.update(index, value, 2 * v, low, middle);
    else this.update(index, value, 2 * v + 1, middle + 1, high);
    this.#tree[v] = this.combine(this.#tree[2 * v], this.#tree[2 * v + 1]);
  }

  #build(v: number, low: number, high: number, values: readonly T[]): T {
    if (low === high) return (this.#tree[v] = values[low]);
    const middle = (low + high) >> 1;
    return (this.#tree[v] = this.combine(
      this.#build(2 * v, low, middle, values),
      this.#build(2 * v + 1, middle + 1, high, values),
    ));
  }
}
