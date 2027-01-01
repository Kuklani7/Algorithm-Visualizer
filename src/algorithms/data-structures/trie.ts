import {
  defineStructure,
  wordArgument,
  type OperationContext,
} from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import type { SequenceView, Tone, TreeView } from "@/types/view";

export interface TrieNode {
  readonly children: Map<string, TrieNode>;
  isWord: boolean;
}
const NODE_LIMIT = 40;
const create = (): TrieNode => ({ children: new Map(), isWord: false });

export function wordsIn(node: TrieNode, prefix = ""): string[] {
  return [
    ...(node.isWord ? [prefix] : []),
    ...[...node.children]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .flatMap(([letter, child]) => wordsIn(child, prefix + letter)),
  ];
}
const sizeOf = (node: TrieNode): number =>
  1 + [...node.children.values()].reduce((n, child) => n + sizeOf(child), 0);

function trieView(root: TrieNode, marks: ReadonlyMap<string, Tone> = new Map()): TreeView {
  const nodes: TreeView["nodes"][number][] = [];
  const walk = (node: TrieNode, prefix: string) => {
    const letters = [...node.children.keys()].sort();
    // Ids are prefixes, so shared prefixes are visibly the same nodes.
    nodes.push({
      id: `/${prefix}`,
      label: prefix.slice(-1) || "root",
      ...(node.isWord && { note: "word" }),
      tone: marks.get(prefix) ?? (node.isWord ? "done" : "idle"),
      children: letters.map((l) => `/${prefix}${l}`),
    });
    for (const l of letters) walk(node.children.get(l) ?? create(), prefix + l);
  };
  walk(root, "");
  return { kind: "tree", title: "Trie", slot: "stage", roots: ["/"], nodes };
}
const words = (root: TrieNode): SequenceView => ({
  kind: "sequence",
  title: "Stored words",
  items: wordsIn(root).map((w) => ({ id: w, label: w })),
});

/** Follows `word` from the root and reports each character. Returns the nodes on the way. */
function follow(root: TrieNode, word: string, line: number, step: Reporter): TrieNode[] {
  const path = [root];
  for (const [i, letter] of [...word].entries()) {
    const next = path[i]?.children.get(letter);
    if (!next) {
      step(
        {
          op: "No link",
          lines: [line],
          text: `There is no link for "${letter}" after "${word.slice(0, i)}".`,
          vars: { word },
        },
        i,
        "bad",
      );
      return path;
    }
    path.push(next);
    step(
      { op: "Follow link", lines: [line], text: `Follow the link "${letter}".`, vars: { word } },
      i + 1,
    );
  }
  return path;
}
type Reporter = (details: Omit<StepInput, "views">, matched?: number, last?: Tone) => void;
function reporter({ root }: { root: TrieNode }, context: OperationContext, word: string): Reporter {
  return (details, matched = 0, last = "current") =>
    context.step(() => ({
      ...details,
      vars: { words: wordsIn(root).length, nodes: sizeOf(root), ...details.vars },
      views: [
        trieView(
          root,
          new Map(
            Array.from({ length: matched + 1 }, (_, i) => [
              word.slice(0, i),
              i === matched ? last : ("compare" as const),
            ]),
          ),
        ),
        words(root),
      ],
    }));
}
/** Words are lowercase; the interface says so instead of changing them silently. */
const problem = (word: string) =>
  /^[a-z]+$/.test(word) ? null : "Words must contain only the letters a to z, in lower case.";

export const trie = defineStructure({
  pseudocode: [
    "INSERT(T, word)",
    "  for each letter: follow its link,",
    "    creating the node if it is missing",
    "  mark the last node as end of word",
    "SEARCH(T, word)",
    "  follow one link per letter; fail if one is missing",
    "  return whether the last node is an end of word",
    "PREFIX(T, p)",
    "  follow the links of p",
    "  return every word below that node",
    "DELETE(T, word)",
    "  follow the word; remove its end-of-word mark",
    "  going back up, remove nodes that have no",
    "    children and do not end another word",
  ],
  legend: [
    ["idle", "Node"],
    ["compare", "Traversed"],
    ["current", "Current"],
    ["done", "End of word"],
    ["bad", "Mismatch or removal"],
  ],
  facts: [["Cost", "O(L) for a word of length L, however many words are stored."]],
  fields: {},
  example: "insert car; insert cart; insert care; insert dog; insert do; insert cat",
  create: () => ({ root: create() }),
  views: ({ root }) => [trieView(root), words(root)],
  operations: [
    {
      id: "insert",
      label: "Insert word",
      args: [wordArgument("Word", "done")],
      run(s, context) {
        const word = context.text(0);
        const step = reporter(s, context, word);
        const invalid = problem(word);
        if (invalid)
          return step({ op: "Invalid word", lines: [1], text: invalid, result: "Nothing changed" });
        if (sizeOf(s.root) + word.length > NODE_LIMIT)
          return step({
            op: "Limit",
            lines: [1],
            text: `This view shows about ${NODE_LIMIT} nodes, so "${word}" was not inserted.`,
            result: "Nothing changed",
          });
        step({
          op: "Start",
          lines: [1],
          text: `Insert "${word}", starting at the root.`,
          vars: { word },
        });
        let node = s.root;
        for (const [i, letter] of [...word].entries()) {
          const existing = node.children.get(letter);
          const next = existing ?? create();
          node.children.set(letter, next);
          node = next;
          step(
            {
              op: existing ? "Follow link" : "Create node",
              lines: existing ? [2] : [2, 3],
              text: existing
                ? `The link "${letter}" exists already, so this prefix is shared.`
                : `There is no link "${letter}" yet, so a node is created.`,
              vars: { word },
            },
            i + 1,
          );
        }
        const known = node.isWord;
        node.isWord = true;
        step(
          {
            op: "Mark word",
            lines: [4],
            text: known
              ? `"${word}" was already stored, so nothing changes.`
              : `The last node is marked as the end of "${word}".`,
            vars: { word },
            result: known ? `"${word}" was already stored` : `Inserted "${word}"`,
          },
          word.length,
          "done",
        );
      },
    },
    {
      id: "search",
      label: "Search word",
      args: [wordArgument("Word", "care")],
      run(s, context) {
        const word = context.text(0);
        const step = reporter(s, context, word);
        const path = follow(s.root, word, 6, step);
        const reached = path.length === word.length + 1;
        const found = reached && word !== "" && path.at(-1)?.isWord === true;
        step(
          {
            op: found ? "Found" : "Not found",
            lines: [7],
            text: found
              ? "The last node is marked as the end of a word."
              : reached
                ? `"${word}" is only a prefix of other words. Its last node is not marked.`
                : "A link was missing, so the word is not stored.",
            vars: { word },
            result: found ? `"${word}" is stored` : `"${word}" is not stored`,
          },
          path.length - 1,
          found ? "done" : "bad",
        );
      },
    },
    {
      id: "prefix",
      label: "Prefix search",
      args: [wordArgument("Prefix", "ca")],
      run(s, context) {
        const prefix = context.text(0);
        const step = reporter(s, context, prefix);
        const path = follow(s.root, prefix, 9, step);
        const end = path.at(-1);
        const matches = end && path.length === prefix.length + 1 ? wordsIn(end, prefix) : [];
        step(
          {
            op: "Finished",
            lines: [10],
            text:
              matches.length > 0
                ? `Every word below this node starts with "${prefix}".`
                : "No stored word starts this way.",
            vars: { prefix },
            result:
              matches.length > 0
                ? `${matches.length} ${matches.length === 1 ? "match" : "matches"}: ${matches.join(", ")}`
                : "No matches",
          },
          path.length - 1,
          matches.length > 0 ? "done" : "bad",
        );
      },
    },
    {
      id: "delete",
      label: "Delete word",
      args: [wordArgument("Word", "cart")],
      run(s, context) {
        const word = context.text(0);
        const step = reporter(s, context, word);
        const path = follow(s.root, word, 12, step);
        const end = path.at(-1);
        if (!end?.isWord || path.length !== word.length + 1)
          return step(
            {
              op: "Not found",
              lines: [12],
              text: `"${word}" is not stored, so nothing is removed.`,
              vars: { word },
              result: "Nothing changed",
            },
            path.length - 1,
            "bad",
          );
        end.isWord = false;
        step(
          {
            op: "Unmark",
            lines: [12],
            text: `The node no longer ends a word. Its links stay for now.`,
            vars: { word },
          },
          word.length,
        );
        for (let i = word.length; i > 0; i--) {
          const node = path[i];
          if (!node || node.children.size > 0 || node.isWord) {
            step(
              {
                op: "Stop",
                lines: [13, 14],
                text: `"${word.slice(0, i)}" is still needed by another word, so it stays.`,
                vars: { word },
              },
              i,
            );
            break;
          }
          path[i - 1]?.children.delete(word.charAt(i - 1));
          step(
            {
              op: "Remove node",
              lines: [13, 14],
              text: `"${word.slice(0, i)}" leads to no other word, so its node is removed.`,
              vars: { word },
            },
            i - 1,
          );
        }
        step({
          op: "Finished",
          lines: [14],
          text: "All other words are untouched.",
          result: `Deleted "${word}"`,
        });
      },
    },
  ],
});
