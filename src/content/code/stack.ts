export class Stack<T> {
  #items: T[] = [];

  get size() {
    return this.#items.length;
  }

  push(value: T): void {
    this.#items.push(value);
  }

  pop(): T {
    const value = this.peek();
    this.#items.pop();
    return value;
  }

  peek(): T {
    if (this.#items.length === 0) throw new RangeError("The stack is empty");
    return this.#items[this.#items.length - 1];
  }
}
