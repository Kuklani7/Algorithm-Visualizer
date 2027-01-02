type Side = 0 | 1;

export class Node {
  isRed = true;
  /** Left and right. */
  child: [Node | null, Node | null] = [null, null];
  constructor(
    public key: number,
    public parent: Node | null,
  ) {}
}

/** Missing children are black. */
const isRed = (node: Node | null): node is Node => node !== null && node.isRed;
const opposite = (side: Side): Side => (side === 0 ? 1 : 0);
const sideOf = (node: Node): Side => (node.parent?.child[1] === node ? 1 : 0);

export class RedBlackTree {
  root: Node | null = null;

  find(key: number): Node | null {
    let node = this.root;
    while (node && node.key !== key) node = node.child[key > node.key ? 1 : 0];
    return node;
  }

  insert(key: number): void {
    let parent: Node | null = null;
    for (let at = this.root; at; at = at.child[key > at.key ? 1 : 0]) {
      if (at.key === key) return;
      parent = at;
    }
    let node = new Node(key, parent);
    if (parent) parent.child[key > parent.key ? 1 : 0] = node;
    else this.root = node;

    while (isRed(node.parent)) {
      const grandparent: Node = node.parent.parent!; // A red node is never the root.
      const side = sideOf(node.parent);
      const uncle = grandparent.child[opposite(side)];
      if (isRed(uncle)) {
        node.parent.isRed = uncle.isRed = false;
        grandparent.isRed = true;
        node = grandparent;
        continue;
      }
      if (sideOf(node) !== side) this.#rotate(node.parent, side);
      grandparent.child[side]!.isRed = false;
      grandparent.isRed = true;
      this.#rotate(grandparent, opposite(side));
      break;
    }
    this.root!.isRed = false;
  }

  delete(key: number): void {
    let node = this.find(key);
    if (!node) return;
    if (node.child[0] && node.child[1]) {
      let successor = node.child[1];
      while (successor.child[0]) successor = successor.child[0];
      node.key = successor.key;
      node = successor;
    }
    const child = node.child[0] ?? node.child[1];
    const side = sideOf(node);
    this.#replace(node, child);
    if (!node.isRed) this.#repair(child, node.parent, side);
  }

  /** The subtree at this side of parent lacks one black node. */
  #repair(node: Node | null, parent: Node | null, side: Side): void {
    while (parent && !isRed(node)) {
      const far = opposite(side);
      let sibling = parent.child[far]!;
      if (sibling.isRed) {
        sibling.isRed = false;
        parent.isRed = true;
        this.#rotate(parent, side);
        sibling = parent.child[far]!;
      }
      if (!isRed(sibling.child[0]) && !isRed(sibling.child[1])) {
        sibling.isRed = true;
        node = parent;
        parent = node.parent;
        side = sideOf(node);
        continue;
      }
      if (!isRed(sibling.child[far])) {
        sibling.child[side]!.isRed = false;
        sibling.isRed = true;
        this.#rotate(sibling, far);
        sibling = parent.child[far]!;
      }
      sibling.isRed = parent.isRed;
      parent.isRed = false;
      sibling.child[far]!.isRed = false;
      this.#rotate(parent, side);
      return;
    }
    if (node) node.isRed = false;
  }

  /** Moves node down to the given side. Its other child takes its place. */
  #rotate(node: Node, side: Side): void {
    const top = node.child[opposite(side)]!;
    const inner = top.child[side];
    node.child[opposite(side)] = inner;
    if (inner) inner.parent = node;
    this.#replace(node, top);
    top.child[side] = node;
    node.parent = top;
  }

  #replace(node: Node, other: Node | null): void {
    if (node.parent) node.parent.child[sideOf(node)] = other;
    else this.root = other;
    if (other) other.parent = node.parent;
  }
}
