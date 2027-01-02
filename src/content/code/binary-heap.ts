export class MinHeap {
  #a: number[];

  /** Builds the heap in O(n). */
  constructor(values: readonly number[] = []) {
    this.#a = [...values];
    for (let i = (this.#a.length >> 1) - 1; i >= 0; i--) this.#siftDown(i);
  }

  get size() {
    return this.#a.length;
  }

  insert(value: number): void {
    let i = this.#a.push(value) - 1;
    for (let parent = (i - 1) >> 1; i > 0 && this.#a[i] < this.#a[parent]; parent = (i - 1) >> 1) {
      this.#swap(i, parent);
      i = parent;
    }
  }

  extractMin(): number {
    if (this.#a.length === 0) throw new RangeError("The heap is empty");
    this.#swap(0, this.#a.length - 1);
    const smallest = this.#a.pop()!;
    this.#siftDown(0);
    return smallest;
  }

  #siftDown(i: number): void {
    for (;;) {
      let smallest = i;
      for (const child of [2 * i + 1, 2 * i + 2])
        if (child < this.#a.length && this.#a[child] < this.#a[smallest]) smallest = child;
      if (smallest === i) return;
      this.#swap(i, smallest);
      i = smallest;
    }
  }

  #swap(i: number, j: number): void {
    [this.#a[i], this.#a[j]] = [this.#a[j], this.#a[i]];
  }
}
