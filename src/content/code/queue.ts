/** A queue in a circular array with a fixed capacity. */
export class CircularQueue<T> {
  #slots: (T | undefined)[];
  #front = 0;
  #size = 0;

  constructor(capacity: number) {
    this.#slots = Array(capacity);
  }

  get size() {
    return this.#size;
  }

  enqueue(value: T): void {
    if (this.#size === this.#slots.length) throw new RangeError("The queue is full");
    this.#slots[(this.#front + this.#size) % this.#slots.length] = value;
    this.#size++;
  }

  dequeue(): T {
    if (this.#size === 0) throw new RangeError("The queue is empty");
    const value = this.#slots[this.#front] as T;
    this.#slots[this.#front] = undefined;
    this.#front = (this.#front + 1) % this.#slots.length;
    this.#size--;
    return value;
  }
}
