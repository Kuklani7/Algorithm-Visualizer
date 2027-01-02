import type { TreeNode } from "@/types/view";

const GAP = 14;
const LEVEL = 66;
const MARGIN = 10;
export const NODE_HEIGHT = 30;

export interface PlacedNode {
  readonly node: TreeNode;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly parent: string | null;
}
export interface TreeLayout {
  readonly placed: ReadonlyMap<string, PlacedNode>;
  readonly width: number;
  readonly height: number;
}

/**
 * Children left to right, parents centered above them, and no overlap. Where a node has two
 * positions and one is empty, the node stays on the correct side of its child.
 */
export function layoutTree(nodes: readonly TreeNode[], roots: readonly string[]): TreeLayout {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const placed = new Map<
    string,
    { node: TreeNode; x: number; y: number; width: number; parent: string | null }
  >();
  // The first free x at every depth, so subtrees tuck under each other without touching.
  const free: number[] = [];
  let deepest = 0;

  const shift = (id: string, by: number) => {
    const at = placed.get(id);
    if (!at) return;
    at.x += by;
    const depth = (at.y - MARGIN - NODE_HEIGHT / 2) / LEVEL;
    free[depth] = Math.max(free[depth] ?? 0, at.x + at.width / 2 + GAP);
    for (const child of at.node.children) if (child) shift(child, by);
  };

  const place = (id: string, depth: number, parent: string | null): number => {
    const node = byId.get(id);
    if (!node) return 0;
    const width = Math.max(32, [...node.label].length * 8 + 16, [...(node.note ?? "")].length * 6);
    const children = node.children.filter((c) => c !== null);
    const xs = children.map((child) => place(child, depth + 1, id));
    const start = (free[depth] ?? MARGIN) + width / 2;
    let x = start;
    const first = xs[0];
    if (first !== undefined) {
      const middle = (first + (xs[xs.length - 1] ?? first)) / 2;
      const offset =
        node.children.length === 2 && children.length === 1
          ? node.children[0] === null
            ? -24
            : 24
          : 0;
      x = middle + offset;
      if (x < start) {
        const by = start - x;
        for (const child of children) shift(child, by);
        x = start;
      }
    }
    placed.set(id, { node, x, y: MARGIN + NODE_HEIGHT / 2 + depth * LEVEL, width, parent });
    free[depth] = Math.max(free[depth] ?? 0, x + width / 2 + GAP);
    deepest = Math.max(deepest, depth);
    return x;
  };
  for (const root of roots) {
    place(root, 0, null);
    // Separate trees never share columns.
    const right = Math.max(0, ...free);
    for (let d = 0; d <= deepest; d++) free[d] = right;
  }
  return {
    placed,
    width: Math.max(MARGIN * 2, ...free) - GAP + MARGIN,
    height: deepest * LEVEL + NODE_HEIGHT + MARGIN * 2 + 16,
  };
}
