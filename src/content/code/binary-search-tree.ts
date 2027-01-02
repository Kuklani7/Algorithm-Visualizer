export type Tree = { key: number; left: Tree | null; right: Tree | null } | null;

export function contains(tree: Tree, key: number): boolean {
  while (tree && tree.key !== key) tree = key < tree.key ? tree.left : tree.right;
  return tree !== null;
}

/** Returns the root of the changed tree. Duplicates are ignored. */
export function insert(tree: Tree, key: number): Tree {
  if (!tree) return { key, left: null, right: null };
  if (key < tree.key) tree.left = insert(tree.left, key);
  else if (key > tree.key) tree.right = insert(tree.right, key);
  return tree;
}

export function remove(tree: Tree, key: number): Tree {
  if (!tree) return null;
  if (key < tree.key) tree.left = remove(tree.left, key);
  else if (key > tree.key) tree.right = remove(tree.right, key);
  else if (!tree.left) return tree.right;
  else if (!tree.right) return tree.left;
  else {
    let successor = tree.right;
    while (successor.left) successor = successor.left;
    tree.key = successor.key;
    tree.right = remove(tree.right, successor.key);
  }
  return tree;
}

export function inorder(tree: Tree): number[] {
  return tree ? [...inorder(tree.left), tree.key, ...inorder(tree.right)] : [];
}
