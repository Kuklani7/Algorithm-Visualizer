/** Disjoint sets with union by size and path compression. */
export class UnionFind {
  readonly parent = new Map<string, string>();
  readonly #size = new Map<string, number>();

  constructor(items: Iterable<string>) {
    for (const item of items) {
      this.parent.set(item, item);
      this.#size.set(item, 1);
    }
  }

  find(item: string): string {
    let root = item;
    for (let p = this.parent.get(root); p !== undefined && p !== root; p = this.parent.get(root))
      root = p;
    for (let node = item; node !== root;) {
      const next = this.parent.get(node) ?? root;
      this.parent.set(node, root);
      node = next;
    }
    return root;
  }

  /** Returns false when both were already in the same set. */
  union(a: string, b: string): boolean {
    let x = this.find(a);
    let y = this.find(b);
    if (x === y) return false;
    const sizeX = this.#size.get(x) ?? 1;
    const sizeY = this.#size.get(y) ?? 1;
    if (sizeX < sizeY) [x, y] = [y, x];
    this.parent.set(y, x);
    this.#size.set(x, sizeX + sizeY);
    return true;
  }
}
