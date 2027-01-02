/** Prefix sums of a changing array. Positions start at 1. */
export class FenwickTree {
  #tree: number[];

  constructor(values: readonly number[]) {
    this.#tree = [0, ...values];
    for (let i = 1; i < this.#tree.length; i++) {
      const parent = i + (i & -i);
      if (parent < this.#tree.length) this.#tree[parent] += this.#tree[i];
    }
  }

  add(i: number, delta: number): void {
    for (; i < this.#tree.length; i += i & -i) this.#tree[i] += delta;
  }

  prefixSum(i: number): number {
    let sum = 0;
    for (; i > 0; i -= i & -i) sum += this.#tree[i];
    return sum;
  }

  rangeSum(left: number, right: number): number {
    return this.prefixSum(right) - this.prefixSum(left - 1);
  }
}
