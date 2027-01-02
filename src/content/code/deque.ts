/** A double-ended queue in a circular array that grows when it is full. */
export class Deque<T> {
  #slots: (T | undefined)[] = Array(4);
  #front = 0;
  #size = 0;

  get size() {
    return this.#size;
  }

  pushFront(value: T): void {
    this.#growIfFull();
    // Adding the length first avoids a negative remainder.
    this.#front = (this.#front - 1 + this.#slots.length) % this.#slots.length;
    this.#slots[this.#front] = value;
    this.#size++;
  }

  pushBack(value: T): void {
    this.#growIfFull();
    this.#slots[(this.#front + this.#size) % this.#slots.length] = value;
    this.#size++;
  }

  popFront(): T | undefined {
    if (this.#size === 0) return undefined;
    const value = this.#take(this.#front);
    this.#front = (this.#front + 1) % this.#slots.length;
    return value;
  }

  popBack(): T | undefined {
    if (this.#size === 0) return undefined;
    return this.#take((this.#front + this.#size - 1) % this.#slots.length);
  }

  #take(index: number): T | undefined {
    const value = this.#slots[index];
    this.#slots[index] = undefined;
    this.#size--;
    return value;
  }

  #growIfFull(): void {
    const n = this.#slots.length;
    if (this.#size < n) return;
    const larger: (T | undefined)[] = Array(2 * n);
    for (let i = 0; i < n; i++) larger[i] = this.#slots[(this.#front + i) % n];
    this.#slots = larger;
    this.#front = 0;
  }
}
