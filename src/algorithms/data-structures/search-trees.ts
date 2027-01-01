import { defineStructure, intArgument, type OperationContext } from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import type { SequenceView, Tone, TreeNode, TreeView } from "@/types/view";

export interface SearchNode {
  key: number;
  left: SearchNode | null;
  right: SearchNode | null;
  height: number;
}
interface TreeState {
  root: SearchNode | null;
}
const LIMIT = 24;

export function keysInOrder(node: SearchNode | null): number[] {
  return node ? [...keysInOrder(node.left), node.key, ...keysInOrder(node.right)] : [];
}
const heightOf = (node: SearchNode | null) => node?.height ?? 0;
export const balanceOf = (node: SearchNode) => heightOf(node.left) - heightOf(node.right);
const create = (key: number): SearchNode => ({ key, left: null, right: null, height: 1 });
function refresh(node: SearchNode) {
  node.height = 1 + Math.max(heightOf(node.left), heightOf(node.right));
}

type Marks = Readonly<Record<number, Tone>>;
function treeView(root: SearchNode | null, marks: Marks = {}, balanced = false): TreeView {
  const nodes: TreeNode[] = [];
  const walk = (node: SearchNode) => {
    nodes.push({
      id: String(node.key),
      label: String(node.key),
      ...(balanced && { note: `h${node.height} b${balanceOf(node)}` }),
      tone: marks[node.key] ?? "idle",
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
    title: balanced ? "AVL tree (height, balance)" : "Binary search tree",
    slot: "stage",
    roots: root ? [String(root.key)] : [],
    nodes,
  };
}

/** Reports steps for one tree. */
class TreeTrace {
  constructor(
    readonly state: TreeState,
    readonly context: OperationContext,
    readonly balanced: boolean,
  ) {}
  step(details: Omit<StepInput, "views">, marks: Marks = {}, extra: SequenceView[] = []) {
    this.context.step(() => ({
      ...details,
      vars: { size: keysInOrder(this.state.root).length, ...details.vars },
      views: [treeView(this.state.root, marks, this.balanced), ...extra],
    }));
  }
}

/** Walks towards `key` and reports each comparison. Returns the nodes passed, target last if found. */
function descend(t: TreeTrace, key: number, line: number): SearchNode[] {
  const path: SearchNode[] = [];
  let node = t.state.root;
  while (node) {
    path.push(node);
    const at = node.key;
    if (at === key) {
      t.step(
        { op: "Compare", lines: [line], text: `${key} equals ${at}.`, vars: { key } },
        { [at]: "current" },
      );
      return path;
    }
    t.step(
      {
        op: "Compare",
        lines: [line],
        text: `${key} is ${key < at ? "less" : "greater"} than ${at}, so go ${key < at ? "left" : "right"}.`,
        vars: { key },
      },
      { [at]: "compare" },
    );
    node = key < at ? node.left : node.right;
  }
  return path;
}

function search(t: TreeTrace, key: number, line: number) {
  const found = descend(t, key, line).at(-1)?.key === key;
  t.step(
    {
      op: found ? "Found" : "Not found",
      lines: [line],
      text: found
        ? `The search ends at ${key}.`
        : t.state.root
          ? "The next position is empty. If the key existed, it would have to be here."
          : "The tree is empty.",
      vars: { key },
      result: found ? `${key} is in the tree` : `${key} is not in the tree`,
    },
    found ? { [key]: "done" } : {},
  );
}

const LEGEND = [
  ["idle", "Node"],
  ["compare", "Being compared"],
  ["current", "Current"],
  ["done", "Result"],
  ["bad", "Being removed or unbalanced"],
] as const;
const KEY = (initial: number) => intArgument("Key", initial);

export const binarySearchTree = defineStructure({
  pseudocode: [
    "SEARCH(T, k)",
    "  go left if k < key, right if k > key,",
    "    until k is found or the position is empty",
    "INSERT(T, k)",
    "  search for k; if it exists, change nothing",
    "  put k at the empty position",
    "DELETE(T, k)",
    "  search for k",
    "  leaf: remove it",
    "  one child: replace the node by its child",
    "  two children: copy the successor's key here,",
    "    then remove the successor",
    "MINIMUM(T): go left as long as possible",
    "MAXIMUM(T): go right as long as possible",
    "INORDER(u): INORDER(left); visit u; INORDER(right)",
    "PREORDER(u): visit u; PREORDER(left); PREORDER(right)",
    "POSTORDER(u): POSTORDER(left); POSTORDER(right); visit u",
  ],
  legend: LEGEND,
  facts: [
    ["Order", "Left subtree < node < right subtree, at every node"],
    ["Duplicates", "A key that already exists is not inserted again."],
    ["Cost", "O(h) for search, insert, delete, minimum and maximum. O(n) for traversals."],
  ],
  fields: {},
  example:
    "insert 50; insert 30; insert 70; insert 20; insert 40; insert 60; insert 80; insert 65; insert 35",
  create: (): TreeState => ({ root: null }),
  views: (s) => [treeView(s.root)],
  operations: [
    {
      id: "insert",
      label: "Insert",
      args: [KEY(45)],
      run(s, context) {
        const t = new TreeTrace(s, context, false);
        const key = context.int(0);
        if (keysInOrder(s.root).length >= LIMIT)
          return t.step({
            op: "Limit",
            lines: [4],
            text: `This view shows at most ${LIMIT} nodes, so ${key} was not inserted.`,
            result: "Nothing changed",
          });
        const parent = descend(t, key, 5).at(-1);
        if (parent?.key === key)
          return t.step(
            {
              op: "Duplicate",
              lines: [5],
              text: `${key} is already in the tree. Duplicate keys are not stored.`,
              vars: { key },
              result: "Nothing changed",
            },
            { [key]: "done" },
          );
        if (!parent) s.root = create(key);
        else if (key < parent.key) parent.left = create(key);
        else parent.right = create(key);
        t.step(
          {
            op: "Insert",
            lines: [6],
            text: parent
              ? `The position to the ${key < parent.key ? "left" : "right"} of ${parent.key} is empty, so ${key} goes there.`
              : `The tree was empty, so ${key} becomes the root.`,
            vars: { key },
            result: `Inserted ${key}`,
          },
          { [key]: "done" },
        );
      },
    },
    {
      id: "search",
      label: "Search",
      args: [KEY(60)],
      run: (s, context) => search(new TreeTrace(s, context, false), context.int(0), 2),
    },
    {
      id: "delete",
      label: "Delete",
      args: [KEY(30)],
      run(s, context) {
        const t = new TreeTrace(s, context, false);
        const key = context.int(0);
        const path = descend(t, key, 8);
        const node = path.at(-1);
        if (node?.key !== key)
          return t.step({
            op: "Not found",
            lines: [8],
            text: `${key} is not in the tree.`,
            vars: { key },
            result: "Nothing changed",
          });
        const replace = (
          parent: SearchNode | undefined,
          old: SearchNode,
          by: SearchNode | null,
        ) => {
          if (!parent) s.root = by;
          else if (parent.left === old) parent.left = by;
          else parent.right = by;
        };
        if (node.left && node.right) {
          let parent = node;
          let successor = node.right;
          t.step(
            {
              op: "Two children",
              lines: [11],
              text: `${key} has two children. Its successor, the smallest key in the right subtree, can take its place without breaking the order.`,
              vars: { key },
            },
            { [key]: "bad", [successor.key]: "compare" },
          );
          while (successor.left) {
            parent = successor;
            successor = successor.left;
            t.step(
              {
                op: "Find successor",
                lines: [11],
                text: `Go left to ${successor.key}.`,
                vars: { key },
              },
              { [key]: "bad", [successor.key]: "compare" },
            );
          }
          const next = successor.key;
          t.step(
            {
              op: "Successor found",
              lines: [11],
              text: `${next} has no left child, so it is the successor of ${key}.`,
              vars: { key, successor: next },
            },
            { [key]: "bad", [next]: "current" },
          );
          if (parent === node) parent.right = successor.right;
          else parent.left = successor.right;
          node.key = next;
          return t.step(
            {
              op: "Replace",
              lines: [11, 12],
              text: `${next} takes the place of ${key}, and its old node is removed.`,
              vars: { successor: next },
              result: `Deleted ${key}`,
            },
            { [next]: "done" },
          );
        }
        const child = node.left ?? node.right;
        t.step(
          {
            op: child ? "One child" : "Leaf",
            lines: [child ? 10 : 9],
            text: child
              ? `${key} has one child, ${child.key}. That whole subtree lies on the same side of the parent, so it can move up.`
              : `${key} is a leaf, so it can simply be removed.`,
            vars: { key },
          },
          { [key]: "bad", ...(child && { [child.key]: "compare" as const }) },
        );
        replace(path.at(-2), node, child);
        t.step(
          {
            op: "Remove",
            lines: [child ? 10 : 9],
            text: child ? `${child.key} replaces ${key}.` : `${key} is gone.`,
            result: `Deleted ${key}`,
          },
          child ? { [child.key]: "done" } : {},
        );
      },
    },
    ...(["minimum", "maximum"] as const).map((kind) => ({
      id: kind,
      label: kind === "minimum" ? "Minimum" : "Maximum",
      args: [],
      run(s: TreeState, context: OperationContext) {
        const t = new TreeTrace(s, context, false);
        const line = kind === "minimum" ? 13 : 14;
        let node = s.root;
        if (!node)
          return t.step({
            op: "Empty",
            lines: [line],
            text: `An empty tree has no ${kind}.`,
            result: `No ${kind}`,
          });
        for (
          let next = kind === "minimum" ? node.left : node.right;
          next;
          next = kind === "minimum" ? node.left : node.right
        ) {
          t.step(
            {
              op: "Go on",
              lines: [line],
              text: `${node.key} has a ${kind === "minimum" ? "left" : "right"} child, so a ${kind === "minimum" ? "smaller" : "larger"} key exists.`,
            },
            { [node.key]: "compare" },
          );
          node = next;
        }
        t.step(
          {
            op: "Found",
            lines: [line],
            text: `${node.key} has no ${kind === "minimum" ? "left" : "right"} child, so nothing is ${kind === "minimum" ? "smaller" : "larger"}.`,
            result: `The ${kind} is ${node.key}`,
          },
          { [node.key]: "done" },
        );
      },
    })),
    ...(["inorder", "preorder", "postorder"] as const).map((kind, i) => ({
      id: kind,
      label: `${kind.charAt(0).toUpperCase()}${kind.slice(1)}`,
      args: [],
      run(s: TreeState, context: OperationContext) {
        const t = new TreeTrace(s, context, false);
        const order: number[] = [];
        const marks: Record<number, Tone> = {};
        const visit = (node: SearchNode) => {
          order.push(node.key);
          marks[node.key] = "current";
          t.step(
            { op: "Visit", lines: [15 + i], text: `Visit ${node.key} as number ${order.length}.` },
            marks,
            [
              {
                kind: "sequence",
                title: "Visited",
                items: order.map((k) => ({ id: String(k), label: String(k) })),
              },
            ],
          );
          marks[node.key] = "done";
        };
        const walk = (node: SearchNode | null) => {
          if (!node) return;
          if (kind === "preorder") visit(node);
          walk(node.left);
          if (kind === "inorder") visit(node);
          walk(node.right);
          if (kind === "postorder") visit(node);
        };
        walk(s.root);
        const text = {
          inorder: "Inorder visits a search tree in ascending order.",
          preorder:
            "Preorder visits every node before its subtrees, which is useful for copying a tree.",
          postorder:
            "Postorder visits every node after its subtrees, which is useful for deleting a tree.",
        }[kind];
        t.step(
          {
            op: "Finished",
            lines: [15 + i],
            text: s.root ? text : "The tree is empty.",
            result: order.length > 0 ? order.join(", ") : "Nothing to visit",
          },
          marks,
          [
            {
              kind: "sequence",
              title: "Visited",
              items: order.map((k) => ({ id: String(k), label: String(k) })),
            },
          ],
        );
      },
    })),
  ],
});

/** Recomputes heights and rotates where needed. `set` stores the new root of the subtree. */
function rebalance(t: TreeTrace, node: SearchNode, set: (n: SearchNode) => void) {
  refresh(node);
  const balance = balanceOf(node);
  t.step(
    {
      op: "Check balance",
      lines: [6, 7],
      text: `${node.key} has height ${node.height} and balance ${balance}.${Math.abs(balance) > 1 ? " That is outside −1 to 1, so it must be rotated." : ""}`,
      formula: `${heightOf(node.left)} − ${heightOf(node.right)} = ${balance}`,
      vars: { node: node.key },
    },
    { [node.key]: Math.abs(balance) > 1 ? "bad" : "compare" },
  );
  if (Math.abs(balance) <= 1) return;

  const rotate = (top: SearchNode, direction: "left" | "right"): SearchNode => {
    const up = direction === "right" ? top.left : top.right;
    if (!up) return top;
    if (direction === "right") {
      top.left = up.right;
      up.right = top;
    } else {
      top.right = up.left;
      up.left = top;
    }
    refresh(top);
    refresh(up);
    return up;
  };
  const heavy = balance > 0 ? node.left : node.right;
  if (!heavy) return;
  const inner = balance > 0 ? balanceOf(heavy) < 0 : balanceOf(heavy) > 0;
  const outerTurn = balance > 0 ? "right" : "left";
  const name = balance > 0 ? (inner ? "Left-right" : "Right") : inner ? "Right-left" : "Left";
  const line = balance > 0 ? (inner ? 9 : 8) : inner ? 11 : 10;
  t.step(
    {
      op: `${name} rotation`,
      lines: [line],
      text: inner
        ? `The extra height is on the inner side of ${heavy.key}, so one rotation is not enough. First ${heavy.key} is rotated ${balance > 0 ? "left" : "right"}.`
        : `The extra height is on the outer side of ${heavy.key}, so a single ${outerTurn} rotation at ${node.key} fixes it.`,
      vars: { node: node.key },
    },
    { [node.key]: "bad", [heavy.key]: "current" },
  );
  if (inner) {
    const turned = rotate(heavy, balance > 0 ? "left" : "right");
    if (balance > 0) node.left = turned;
    else node.right = turned;
    t.step(
      {
        op: "First rotation",
        lines: [line],
        text: `${turned.key} moved above ${heavy.key}. The extra height is now on the outer side, ready for the second rotation at ${node.key}.`,
        vars: { node: node.key },
      },
      { [node.key]: "bad", [turned.key]: "current" },
    );
  }
  const top = rotate(node, outerTurn);
  set(top);
  t.step(
    {
      op: "Rotated",
      lines: [line],
      text: `${top.key} is now above ${node.key}. The left-to-right order of the keys has not changed, and the balance is restored.`,
      vars: { node: top.key },
    },
    { [top.key]: "done", [node.key]: "current" },
  );
}

export const avlTree = defineStructure({
  pseudocode: [
    "SEARCH(T, k): as in a binary search tree",
    "INSERT(T, k): insert as in a binary search tree,",
    "  then REBALANCE every node on the way back up",
    "DELETE(T, k): delete as in a binary search tree,",
    "  then REBALANCE every node on the way back up",
    "REBALANCE(u)",
    "  balance ← height(left) − height(right)",
    "  balance = 2, left child ≥ 0: rotate u right",
    "  balance = 2, left child < 0: rotate left child left, u right",
    "  balance = −2, right child ≤ 0: rotate u left",
    "  balance = −2, right child > 0: rotate right child right, u left",
  ],
  legend: LEGEND,
  facts: [
    ["Invariant", "At every node, the heights of the two subtrees differ by at most 1."],
    ["Labels", "h is the height of the node, b its balance factor."],
    ["Duplicates", "A key that already exists is not inserted again."],
  ],
  fields: {},
  example:
    "insert 40; insert 20; insert 60; insert 10; insert 30; insert 50; insert 70; insert 25; insert 27",
  create: (): TreeState => ({ root: null }),
  views: (s) => [treeView(s.root, {}, true)],
  operations: [
    {
      id: "insert",
      label: "Insert",
      args: [KEY(28)],
      run(s, context) {
        const t = new TreeTrace(s, context, true);
        const key = context.int(0);
        if (keysInOrder(s.root).length >= LIMIT)
          return t.step({
            op: "Limit",
            lines: [2],
            text: `This view shows at most ${LIMIT} nodes, so ${key} was not inserted.`,
            result: "Nothing changed",
          });
        const path = descend(t, key, 2);
        const parent = path.at(-1);
        if (parent?.key === key)
          return t.step(
            {
              op: "Duplicate",
              lines: [2],
              text: `${key} is already in the tree. Duplicate keys are not stored.`,
              vars: { key },
              result: "Nothing changed",
            },
            { [key]: "done" },
          );
        if (!parent) s.root = create(key);
        else if (key < parent.key) parent.left = create(key);
        else parent.right = create(key);
        t.step(
          {
            op: "Insert",
            lines: [2],
            text: parent
              ? `${key} is attached below ${parent.key}. Now every ancestor is checked, from the bottom up.`
              : `${key} becomes the root.`,
            vars: { key },
          },
          { [key]: "done" },
        );
        climb(t, path);
        t.step(
          {
            op: "Finished",
            lines: [3],
            text: "Every node is balanced again.",
            vars: { key },
            result: `Inserted ${key}`,
          },
          { [key]: "done" },
        );
      },
    },
    {
      id: "delete",
      label: "Delete",
      args: [KEY(60)],
      run(s, context) {
        const t = new TreeTrace(s, context, true);
        const key = context.int(0);
        const path = descend(t, key, 4);
        const node = path.at(-1);
        if (node?.key !== key)
          return t.step({
            op: "Not found",
            lines: [4],
            text: `${key} is not in the tree.`,
            vars: { key },
            result: "Nothing changed",
          });
        let removed = node;
        if (node.left && node.right) {
          for (let next: SearchNode | null = node.right; next; next = next.left) {
            path.push(next);
            removed = next;
          }
          t.step(
            {
              op: "Two children",
              lines: [4],
              text: `${key} has two children, so its successor ${removed.key} takes its place.`,
              vars: { key },
            },
            { [key]: "bad", [removed.key]: "current" },
          );
        } else {
          t.step(
            {
              op: node.left || node.right ? "One child" : "Leaf",
              lines: [4],
              text:
                node.left || node.right
                  ? `${key} has one child, which moves up.`
                  : `${key} is a leaf and can be removed.`,
              vars: { key },
            },
            { [key]: "bad" },
          );
        }
        const parent = path[path.length - 2];
        const child = removed.left ?? removed.right;
        if (!parent) s.root = child;
        else if (parent.left === removed) parent.left = child;
        else parent.right = child;
        node.key = removed === node ? node.key : removed.key;
        path.pop();
        t.step({
          op: "Remove",
          lines: [4, 5],
          text: `${key} is gone. Its ancestors may have lost height, so they are checked from the bottom up.`,
        });
        climb(t, path);
        t.step({
          op: "Finished",
          lines: [5],
          text: "Every node is balanced again.",
          result: `Deleted ${key}`,
        });
      },
    },
    {
      id: "search",
      label: "Search",
      args: [KEY(27)],
      run: (s, context) => search(new TreeTrace(s, context, true), context.int(0), 1),
    },
  ],
});

/** Rebalances every node of a root-to-leaf path, deepest first. */
function climb(t: TreeTrace, path: readonly SearchNode[]) {
  for (let i = path.length - 1; i >= 0; i--) {
    const node = path[i];
    const parent = path[i - 1];
    if (!node) continue;
    rebalance(t, node, (top) => {
      if (!parent) t.state.root = top;
      else if (parent.left === node) parent.left = top;
      else parent.right = top;
    });
  }
}
