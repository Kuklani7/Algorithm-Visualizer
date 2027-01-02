export type Node = { key: number; height: number; left: Node | null; right: Node | null };

const height = (node: Node | null) => node?.height ?? 0;

function update(node: Node): void {
  node.height = 1 + Math.max(height(node.left), height(node.right));
}

/** Moves node down to the given side. Its other child takes its place. */
function rotate(node: Node, side: "left" | "right"): Node {
  const other = side === "left" ? "right" : "left";
  const top = node[other]!;
  node[other] = top[side];
  top[side] = node;
  update(node);
  update(top);
  return top;
}

function rebalance(node: Node): Node {
  update(node);
  const balance = height(node.left) - height(node.right);
  if (balance > 1) {
    if (height(node.left!.left) < height(node.left!.right)) node.left = rotate(node.left!, "left");
    return rotate(node, "right");
  }
  if (balance < -1) {
    if (height(node.right!.right) < height(node.right!.left))
      node.right = rotate(node.right!, "right");
    return rotate(node, "left");
  }
  return node;
}

/** Returns the root of the changed tree. Duplicates are ignored. */
export function insert(node: Node | null, key: number): Node {
  if (!node) return { key, height: 1, left: null, right: null };
  if (key < node.key) node.left = insert(node.left, key);
  else if (key > node.key) node.right = insert(node.right, key);
  return rebalance(node);
}

export function remove(node: Node | null, key: number): Node | null {
  if (!node) return null;
  if (key < node.key) node.left = remove(node.left, key);
  else if (key > node.key) node.right = remove(node.right, key);
  else if (!node.left || !node.right) return node.left ?? node.right;
  else {
    let successor = node.right;
    while (successor.left) successor = successor.left;
    node.key = successor.key;
    node.right = remove(node.right, successor.key);
  }
  return rebalance(node);
}
