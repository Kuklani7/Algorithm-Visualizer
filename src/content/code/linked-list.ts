type Node<T> = { value: T; next: Node<T> | null };

export class LinkedList<T> {
  #head: Node<T> | null = null;

  insert(index: number, value: T): void {
    if (index === 0) {
      this.#head = { value, next: this.#head };
      return;
    }
    const before = this.#nodeAt(index - 1);
    before.next = { value, next: before.next };
  }

  delete(index: number): void {
    if (index === 0 && this.#head) {
      this.#head = this.#head.next;
      return;
    }
    const before = this.#nodeAt(index - 1);
    if (!before.next) throw new RangeError("No such index");
    before.next = before.next.next;
  }

  reverse(): void {
    let previous: Node<T> | null = null;
    for (let node = this.#head; node;) {
      const next: Node<T> | null = node.next;
      node.next = previous;
      previous = node;
      node = next;
    }
    this.#head = previous;
  }

  *[Symbol.iterator]() {
    for (let node = this.#head; node; node = node.next) yield node.value;
  }

  #nodeAt(index: number): Node<T> {
    let node = this.#head;
    for (let i = 0; i < index && node; i++) node = node.next;
    if (!node || index < 0) throw new RangeError("No such index");
    return node;
  }
}
