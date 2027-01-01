import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { TreeNode } from "@/types/view";
import { compareLabels } from "@/utils/graph";
import { MinHeap } from "@/utils/min-heap";

interface Node {
  readonly id: string;
  readonly count: number;
  /** Creation order. Breaks ties so that the code is always the same. */
  readonly order: number;
  readonly symbol?: string;
  readonly left?: Node;
  readonly right?: Node;
}

const visible = (symbol: string) => (symbol === " " ? "␣" : symbol === "\n" ? "↵" : symbol);

export function decodeHuffman(codes: ReadonlyMap<string, string>, bits: string): string {
  const symbols = new Map([...codes].map(([symbol, code]) => [code, symbol]));
  let text = "";
  let code = "";
  for (const bit of bits) {
    code += bit;
    const symbol = symbols.get(code);
    if (symbol === undefined) continue;
    text += symbol;
    code = "";
  }
  return text;
}

export const huffmanCoding = defineAlgorithm({
  pseudocode: [
    "HUFFMAN(text)",
    "  count how often each character occurs",
    "  PQ ← one leaf per character, rarest first",
    "  while PQ holds more than one node",
    "    x ← EXTRACT-MIN(PQ); y ← EXTRACT-MIN(PQ)",
    "    insert a parent of x (0) and y (1)",
    "      with frequency x + y",
    "  a character's code is its path from the root",
    "  encode the text; decode it again to verify",
  ],
  legend: [
    ["idle", "Waiting"],
    ["compare", "Two rarest"],
    ["current", "New parent"],
    ["done", "Final tree"],
  ],
  facts: [
    [
      "Ties",
      "Equal frequencies are resolved in favor of the node created first. Leaves are created in character order.",
    ],
    [
      "Baselines",
      "Fixed-length: ⌈log₂ k⌉ bits per character for k distinct characters. 8-bit: one byte per character.",
    ],
    ["Not counted", "The payload excludes the codebook, which a real file must also store."],
  ],
  fields: {
    text: {
      type: "text",
      label: "Text",
      default: "abracadabra",
      maxLength: 60,
      help: "Up to 60 characters. Upper and lower case count as different.",
    },
  },
  run({ text }, recorder) {
    const symbols = [...text];
    const frequency = new Map<string, number>();
    for (const s of symbols) frequency.set(s, (frequency.get(s) ?? 0) + 1);
    const nodes: Node[] = [];
    const create = (node: Omit<Node, "id" | "order">): Node => {
      const created = { ...node, id: String(nodes.length), order: nodes.length };
      nodes.push(created);
      return created;
    };
    const queue = new MinHeap<Node>((a, b) => a.count - b.count || a.order - b.order);
    for (const [symbol, count] of [...frequency].sort(([a], [b]) => compareLabels(a, b)))
      queue.push(create({ symbol, count }));
    const codes = new Map<string, string>();

    const name = (n: Node) => (n.symbol !== undefined ? visible(n.symbol) : `(${n.count})`);
    const step = (
      details: Omit<StepInput, "views">,
      marks: { pair?: readonly Node[]; parent?: Node; done?: boolean } = {},
    ) =>
      recorder.step(() => {
        const children = new Set(nodes.flatMap((n) => [n.left?.id, n.right?.id]));
        const edge = (n: Node) =>
          nodes.some((p) => p.left === n)
            ? { edge: "0" }
            : nodes.some((p) => p.right === n)
              ? { edge: "1" }
              : {};
        return {
          ...details,
          views: [
            {
              kind: "tree",
              title: "Huffman tree",
              slot: "stage",
              roots: nodes
                .filter((n) => !children.has(n.id))
                .sort((a, b) => a.count - b.count || a.order - b.order)
                .map((n) => n.id),
              nodes: nodes.map((n): TreeNode => ({
                id: n.id,
                label: n.symbol !== undefined ? visible(n.symbol) : String(n.count),
                ...(n.symbol !== undefined && { note: String(n.count) }),
                tone: marks.done
                  ? "done"
                  : marks.parent === n
                    ? "current"
                    : marks.pair?.includes(n)
                      ? "compare"
                      : "idle",
                children: n.left && n.right ? [n.left.id, n.right.id] : [],
                ...edge(n),
              })),
            },
            {
              kind: "sequence",
              title: "Priority queue",
              hint: "rarest first",
              items: queue.toSorted().map((n) => ({
                id: n.id,
                label: n.symbol !== undefined ? `${name(n)}: ${n.count}` : name(n),
              })),
            },
            {
              kind: "table",
              title: "Codes",
              corner: "Character",
              columns: [...frequency.keys()].sort(compareLabels).map(visible),
              rows: [
                {
                  label: "Frequency",
                  cells: [...frequency]
                    .sort(([a], [b]) => compareLabels(a, b))
                    .map(([, c]) => ({ value: String(c) })),
                },
                {
                  label: "Code",
                  cells: [...frequency.keys()]
                    .sort(compareLabels)
                    .map((s) => ({ value: codes.get(s) ?? null })),
                },
              ],
            },
          ],
        };
      });

    if (symbols.length === 0) {
      recorder.step(() => ({
        op: "Finished",
        lines: [1],
        text: "The text is empty, so there is nothing to encode.",
        result: "0 bits",
        views: [{ kind: "text", title: "Encoded text", slot: "stage", segments: [] }],
      }));
      return { codes, encoded: "", decoded: "", fixedBits: 0 };
    }
    step({
      op: "Count",
      lines: [1, 2, 3],
      text: `The text has ${symbols.length} characters, ${frequency.size} of them different. Each becomes a leaf.`,
    });
    while (queue.size > 1) {
      const [x, y] = [queue.pop(), queue.pop()];
      if (!x || !y) break;
      step(
        {
          op: "Take two rarest",
          lines: [4, 5],
          text: `${name(x)} and ${name(y)} have the smallest frequencies, ${x.count} and ${y.count}. They can safely get the longest codes.`,
        },
        { pair: [x, y] },
      );
      const parent = create({ count: x.count + y.count, left: x, right: y });
      queue.push(parent);
      step(
        {
          op: "Merge",
          lines: [6, 7],
          text: `A new node joins them. The first one goes left (0), the second right (1).`,
          formula: `${x.count} + ${y.count} = ${parent.count}`,
        },
        { parent, pair: [x, y] },
      );
    }
    const assign = (node: Node, code: string) => {
      // A single distinct character would get an empty code, so it is given one bit.
      if (node.symbol !== undefined) codes.set(node.symbol, code || "0");
      if (node.left) assign(node.left, `${code}0`);
      if (node.right) assign(node.right, `${code}1`);
    };
    const root = queue.pop();
    if (root) assign(root, "");
    step(
      {
        op: "Read codes",
        lines: [8],
        text:
          codes.size === 1
            ? "With a single distinct character the tree has no links, so the character simply gets the code 0."
            : "Reading 0 for left and 1 for right on the way to each leaf gives its code. Characters are only at leaves, so no code is the start of another.",
      },
      { done: true },
    );

    const encoded = symbols.map((s) => codes.get(s) ?? "").join("");
    const decoded = decodeHuffman(codes, encoded);
    const fixedBits = symbols.length * Math.max(1, Math.ceil(Math.log2(frequency.size)));
    const saving = Math.round((1 - encoded.length / fixedBits) * 100);
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: `Decoding the bits gives back ${decoded === text ? "exactly the original text" : "a different text"}. The payload is ${encoded.length} bits, ${saving > 0 ? `${saving}% less than` : "the same as"} a fixed-length code. The codebook is not included.`,
      result: `${encoded.length} bits instead of ${fixedBits} (fixed-length) or ${symbols.length * 8} (8-bit)`,
      views: [
        {
          kind: "tree",
          title: "Huffman tree",
          slot: "stage",
          roots: [root?.id ?? "0"],
          nodes: nodes.map((n): TreeNode => ({
            id: n.id,
            label: n.symbol !== undefined ? visible(n.symbol) : String(n.count),
            ...(n.symbol !== undefined && { note: codes.get(n.symbol) ?? "" }),
            tone: "done",
            children: n.left && n.right ? [n.left.id, n.right.id] : [],
            ...(nodes.some((p) => p.left === n)
              ? { edge: "0" }
              : nodes.some((p) => p.right === n)
                ? { edge: "1" }
                : {}),
          })),
        },
        {
          kind: "text",
          title: "Encoded text",
          segments: symbols.map((s, i) => ({
            text: codes.get(s) ?? "",
            tone: i % 2 === 0 ? "g0" : "g1",
          })),
        },
        { kind: "text", title: "Decoded text", segments: [{ text: decoded }] },
        {
          kind: "table",
          title: "Payload size in bits",
          columns: ["Huffman", "Fixed-length", "8-bit"],
          rows: [
            {
              label: "Bits",
              cells: [encoded.length, fixedBits, symbols.length * 8].map((v) => ({
                value: String(v),
              })),
            },
          ],
        },
      ],
    }));
    return { codes, encoded, decoded, fixedBits };
  },
});
