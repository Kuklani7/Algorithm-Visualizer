export type Node<T> = { value: T; previous: Node<T> | null; next: Node<T> | null };

export class DoublyLinkedList<T> {
  head: Node<T> | null = null;
  tail: Node<T> | null = null;

  insertHead = (value: T) => this.#insert(null, value, this.head);
  insertTail = (value: T) => this.#insert(this.tail, value, null);
  insertAfter = (node: Node<T>, value: T) => this.#insert(node, value, node.next);

  /** Unlinks a node in O(1). Its own pointers lead to both neighbors. */
  delete({ previous, next }: Node<T>): void {
    if (previous) previous.next = next;
    else this.head = next;
    if (next) next.previous = previous;
    else this.tail = previous;
  }

  #insert(previous: Node<T> | null, value: T, next: Node<T> | null): Node<T> {
    const node = { value, previous, next };
    if (previous) previous.next = node;
    else this.head = node;
    if (next) next.previous = node;
    else this.tail = node;
    return node;
  }
}
