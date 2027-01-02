import { defineStructure, intArgument, type OperationContext } from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import type { Tone, TreeNode, TreeView } from "@/types/view";

export interface RedBlackNode {
  key: number;
  isRed: boolean;
  left: RedBlackNode | null;
  right: RedBlackNode | null;
  parent: RedBlackNode | null;
}
interface RedBlackState {
  root: RedBlackNode | null;
}
const LIMIT = 24;
type Side = "left" | "right";
const other = (side: Side): Side => (side === "left" ? "right" : "left");
/** Missing children count as black. */
const isRed = (node: RedBlackNode | null | undefined) => node?.isRed ?? false;
const colorOf = (node: RedBlackNode | null | undefined) => (isRed(node) ? "red" : "black");

export function redBlackKeys(node: RedBlackNode | null): number[] {
  return node ? [...redBlackKeys(node.left), node.key, ...redBlackKeys(node.right)] : [];
}

type Marks = Readonly<Record<number, Tone>>;
function treeView(root: RedBlackNode | null, marks: Marks): TreeView {
  const nodes: TreeNode[] = [];
  const walk = (node: RedBlackNode) => {
    nodes.push({
      id: String(node.key),
      label: String(node.key),
      note: colorOf(node),
      tone: marks[node.key] ?? colorOf(node),
      children:
        node.left || node.right
          ? [node.left ? String(node.left.key) : null, node.right ? String(node.right.key) : null]
          : [],
    });
    if (node.left) walk(node.left);
    if (node.right) walk(node.right);
  };
  if (root) walk(root);
  return {
    kind: "tree",
    title: "Red-black tree",
    slot: "stage",
    roots: root ? [String(root.key)] : [],
    nodes,
  };
}

class Trace {
  constructor(
    readonly s: RedBlackState,
    readonly context: OperationContext,
  ) {}
  step(details: Omit<StepInput, "views">, marks: Marks = {}) {
    this.context.step(() => ({
      ...details,
      vars: { size: redBlackKeys(this.s.root).length, ...details.vars },
      views: [treeView(this.s.root, marks)],
    }));
  }

  /** Moves the child on the opposite side above `node`. */
  rotate(node: RedBlackNode, side: Side) {
    const up = node[other(side)];
    if (!up) return;
    const inner = up[side];
    node[other(side)] = inner;
    if (inner) inner.parent = node;
    this.replace(node, up);
    up[side] = node;
    node.parent = up;
  }
  /** Lets the parent of `node` point to `next` instead. */
  replace(node: RedBlackNode, next: RedBlackNode | null) {
    const { parent } = node;
    if (!parent) this.s.root = next;
    else if (parent.left === node) parent.left = next;
    else parent.right = next;
    if (next) next.parent = parent;
  }

  descend(key: number, line: number): { found: RedBlackNode | null; last: RedBlackNode | null } {
    let last: RedBlackNode | null = null;
    for (let node = this.s.root; node;) {
      const at = node;
      last = at;
      if (at.key === key) {
        this.step(
          { op: "Compare", lines: [line], text: `${key} equals ${at.key}.`, vars: { key } },
          { [key]: "current" },
        );
        return { found: at, last };
      }
      this.step(
        {
          op: "Compare",
          lines: [line],
          text: `${key} is ${key < at.key ? "less" : "greater"} than ${at.key}, so go ${key < at.key ? "left" : "right"}.`,
          vars: { key },
        },
        { [at.key]: "compare" },
      );
      node = key < at.key ? at.left : at.right;
    }
    return { found: null, last };
  }

  fixInsert(start: RedBlackNode) {
    let node = start;
    for (;;) {
      const { parent } = node;
      const grand = parent?.parent;
      if (!parent || !isRed(parent) || !grand) break;
      const side: Side = parent === grand.left ? "left" : "right";
      const uncle = grand[other(side)];
      this.step(
        {
          op: "Red conflict",
          lines: [5],
          text: `${node.key} and its parent ${parent.key} are both red. The uncle is ${uncle ? `${uncle.key} and ${colorOf(uncle)}` : "missing, which counts as black"}.`,
          vars: { node: node.key, parent: parent.key },
        },
        { [node.key]: "current", [parent.key]: "bad" },
      );
      if (uncle && isRed(uncle)) {
        parent.isRed = false;
        uncle.isRed = false;
        grand.isRed = true;
        this.step({
          op: "Recolor",
          lines: [6],
          text: `Parent and uncle become black and the grandparent ${grand.key} red. All paths keep their number of black nodes. The conflict can only remain above, at ${grand.key}.`,
          vars: { node: grand.key },
        });
        node = grand;
        continue;
      }
      if (node === parent[other(side)]) {
        this.rotate(parent, side);
        node = parent;
        this.step({
          op: "Inner rotation",
          lines: [7],
          text: `The red nodes formed a bend. Rotating ${parent.key} ${side} puts them in a straight line.`,
          vars: { node: node.key },
        });
      }
      const top = node.parent;
      if (top) top.isRed = false;
      grand.isRed = true;
      this.rotate(grand, other(side));
      this.step({
        op: "Rotate and recolor",
        lines: [8],
        text: `${top?.key} moves above ${grand.key} and becomes black, ${grand.key} becomes red. No red node has a red child any more.`,
        vars: { node: node.key },
      });
      break;
    }
    if (this.s.root && isRed(this.s.root)) {
      this.s.root.isRed = false;
      this.step({
        op: "Blacken root",
        lines: [9],
        text: `The root ${this.s.root.key} becomes black. That adds one black node to every path equally.`,
      });
    }
  }

  /** `node` (or the empty place at `side` of `parent`) is missing one black node on its paths. */
  fixDelete(start: RedBlackNode | null, above: RedBlackNode | null, place: Side) {
    let [node, parent, side] = [start, above, place];
    while (parent && !isRed(node)) {
      let sibling = parent[other(side)];
      if (!sibling) break;
      const where = `the ${side} side of ${parent.key}`;
      if (isRed(sibling)) {
        const old = sibling.key;
        sibling.isRed = false;
        parent.isRed = true;
        this.rotate(parent, side);
        this.step({
          op: "Red sibling",
          lines: [15],
          text: `Paths on ${where} lack one black node. The sibling ${old} was red, so it is rotated above ${parent.key}. The new sibling is black.`,
          vars: { parent: parent.key },
        });
        sibling = parent[other(side)];
        if (!sibling) break;
      }
      const near = sibling[side];
      const far = sibling[other(side)];
      if (!isRed(near) && !isRed(far)) {
        sibling.isRed = true;
        this.step(
          {
            op: "Recolor sibling",
            lines: [16],
            text: `The sibling ${sibling.key} has no red child, so it becomes red. Now both sides of ${parent.key} lack one black node, and the problem moves up.`,
            vars: { parent: parent.key },
          },
          { [parent.key]: "compare" },
        );
        node = parent;
        parent = node.parent;
        if (parent) side = parent.left === node ? "left" : "right";
        continue;
      }
      if (!isRed(far) && near) {
        near.isRed = false;
        sibling.isRed = true;
        this.rotate(sibling, other(side));
        this.step({
          op: "Inner red child",
          lines: [17],
          text: `The red child ${near.key} of the sibling was on the inner side. A rotation at ${sibling.key} moves the red node to the outer side.`,
          vars: { parent: parent.key },
        });
        sibling = near;
      }
      sibling.isRed = parent.isRed;
      parent.isRed = false;
      const outer = sibling[other(side)];
      if (outer) outer.isRed = false;
      this.rotate(parent, side);
      this.step({
        op: "Outer red child",
        lines: [18],
        text: `${sibling.key} moves above ${parent.key} and takes over its color. Both of its children are black, so every path has the same number of black nodes again.`,
        vars: { parent: parent.key },
      });
      return;
    }
    if (node && isRed(node)) {
      node.isRed = false;
      this.step({
        op: "Blacken",
        lines: [14],
        text: `${node.key} is red. Making it black replaces the missing black node.`,
      });
    }
  }
}

const KEY = (initial: number) => intArgument("Key", initial);

export const redBlackTree = defineStructure({
  pseudocode: [
    "SEARCH(T, k): as in a binary search tree",
    "INSERT(T, k)",
    "  insert k as in a binary search tree and color it red",
    "  while the new node and its parent are red",
    "    look at the uncle, the sibling of the parent",
    "    uncle red: recolor, continue at the grandparent",
    "    bend: rotate the parent to make a straight line",
    "    line: recolor and rotate the grandparent; stop",
    "  color the root black",
    "DELETE(T, k)",
    "  with two children, replace k by its successor and delete that node",
    "  splice the node out; if it was red, stop",
    "  while its place lacks a black node",
    "    a red node takes its place: color it black; stop",
    "    sibling red: rotate, so that the sibling is black",
    "    both children of the sibling black: recolor, move up",
    "    inner child of the sibling red: rotate the sibling",
    "    outer child of the sibling red: recolor, rotate the parent; stop",
  ],
  legend: [
    ["red", "Red node"],
    ["black", "Black node"],
    ["compare", "Being compared"],
    ["current", "Current"],
    ["bad", "Breaks a rule or is removed"],
  ],
  facts: [
    ["Rule 1", "The root is black, and so are the empty positions below the leaves."],
    ["Rule 2", "A red node never has a red child."],
    [
      "Rule 3",
      "Every path from a node down to an empty position has the same number of black nodes.",
    ],
    [
      "Consequence",
      "The longest path is at most twice as long as the shortest, so the height is O(log n).",
    ],
  ],
  fields: {},
  example:
    "insert 40; insert 20; insert 60; insert 10; insert 30; insert 50; insert 70; insert 25; insert 27",
  create: (): RedBlackState => ({ root: null }),
  views: (s) => [treeView(s.root, {})],
  operations: [
    {
      id: "insert",
      label: "Insert",
      args: [KEY(28)],
      run(s, context) {
        const t = new Trace(s, context);
        const key = context.int(0);
        if (redBlackKeys(s.root).length >= LIMIT)
          return t.step({
            op: "Limit",
            lines: [2],
            text: `This view shows at most ${LIMIT} nodes, so ${key} was not inserted.`,
            result: "Nothing changed",
          });
        const { found, last } = t.descend(key, 3);
        if (found)
          return t.step(
            {
              op: "Duplicate",
              lines: [3],
              text: `${key} is already in the tree. Duplicate keys are not stored.`,
              vars: { key },
              result: "Nothing changed",
            },
            { [key]: "done" },
          );
        const node: RedBlackNode = { key, isRed: true, left: null, right: null, parent: last };
        if (!last) s.root = node;
        else if (key < last.key) last.left = node;
        else last.right = node;
        t.step({
          op: "Insert red",
          lines: [3],
          text: last
            ? `${key} is attached below ${last.key}. A red node does not change the number of black nodes on any path.`
            : `${key} becomes the root.`,
          vars: { key },
        });
        t.fixInsert(node);
        t.step({
          op: "Finished",
          lines: [4],
          text: "All rules hold again.",
          vars: { key },
          result: `Inserted ${key}`,
        });
      },
    },
    {
      id: "delete",
      label: "Delete",
      args: [KEY(20)],
      run(s, context) {
        const t = new Trace(s, context);
        const key = context.int(0);
        const { found } = t.descend(key, 10);
        if (!found)
          return t.step({
            op: "Not found",
            lines: [10],
            text: `${key} is not in the tree.`,
            vars: { key },
            result: "Nothing changed",
          });
        let node = found;
        if (found.left && found.right) {
          node = found.right;
          while (node.left) node = node.left;
          t.step(
            {
              op: "Two children",
              lines: [11],
              text: `${key} has two children. Its successor ${node.key} takes its place but keeps the color of the position, and the old node of ${node.key} is removed instead.`,
              vars: { key },
            },
            { [key]: "bad", [node.key]: "current" },
          );
        }
        const wasRed = node.isRed;
        const child = node.left ?? node.right;
        const { parent } = node;
        const side: Side = parent?.right === node ? "right" : "left";
        t.replace(node, child);
        if (node !== found) found.key = node.key;
        t.step({
          op: "Splice out",
          lines: [12],
          text: `The removed node was ${wasRed ? "red, so no path lost a black node" : "black, so the paths through its place now have one black node too few"}.`,
          vars: { key },
        });
        if (!wasRed) t.fixDelete(child, parent, side);
        t.step({
          op: "Finished",
          lines: [wasRed ? 12 : 13],
          text: s.root ? "All rules hold again." : "The tree is empty.",
          result: `Deleted ${key}`,
        });
      },
    },
    {
      id: "search",
      label: "Search",
      args: [KEY(27)],
      run(s, context) {
        const t = new Trace(s, context);
        const key = context.int(0);
        const { found } = t.descend(key, 1);
        t.step(
          {
            op: found ? "Found" : "Not found",
            lines: [1],
            text: found
              ? `The search ends at ${key}. Colors play no role in searching.`
              : s.root
                ? "The next position is empty. If the key existed, it would have to be here."
                : "The tree is empty.",
            vars: { key },
            result: found ? `${key} is in the tree` : `${key} is not in the tree`,
          },
          found ? { [key]: "done" } : {},
        );
      },
    },
  ],
});
