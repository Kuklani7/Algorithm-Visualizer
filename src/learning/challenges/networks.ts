import { nQueens } from "@/algorithms/backtracking";
import { edmondsKarp } from "@/algorithms/graph/edmonds-karp";
import { knuthMorrisPratt } from "@/algorithms/strings";
import { silentRecorder } from "@/engine/recorder";
import type { GraphInput } from "@/types/graph";
import { formatList } from "@/utils/format";
import { compareLabels } from "@/utils/graph";
import { createRandom, randomInt } from "@/utils/random";
import { readList, type Figure } from "../question";
import { sampleGraph, sampleWord } from "../samples";
import {
  arrayFigure,
  numberList,
  numeric,
  readNumbers,
  right,
  wrong,
  type Challenge,
} from "./types";

const network = (seed: number) =>
  sampleGraph(seed, { vertices: 6, edges: 9, maxWeight: 9, directed: true, acyclic: true });
const networkFigure = (graph: GraphInput): Figure => ({
  graph,
  isWeighted: true,
  showsSource: true,
  showsTarget: true,
  views: [
    {
      kind: "graph",
      title: "Flow network",
      slot: "stage",
      vertices: Object.fromEntries(graph.graph.vertices.map((v) => [v.id, { tone: "idle" }])),
      edges: Object.fromEntries(graph.graph.edges.map((e) => [e.id, "idle"])),
    },
  ],
});

/** A word over two letters, in which patterns overlap often. */
const pair = (seed: number) => {
  const pattern = sampleWord(seed, 3, "AB");
  const text = sampleWord(seed + 500, 5, "AB") + pattern + sampleWord(seed + 900, 4, "AB");
  return { text, pattern };
};
const textFigure = (title: string, text: string) => arrayFigure([...text], title);

export const NETWORK_CHALLENGES: readonly Challenge[] = [
  {
    id: "maximum-flow-value",
    title: "How much can flow",
    category: "Network flow",
    difficulty: "Intermediate",
    objective: "Find the value of a maximum flow.",
    related: ["edmonds-karp"],
    create: (seed) => {
      const graph = network(seed);
      const { value, side } = edmondsKarp.run({ graph }, silentRecorder);
      const out = graph.graph.edges
        .filter((e) => e.source === graph.source)
        .reduce((sum, e) => sum + e.weight, 0);
      return {
        ...networkFigure(graph),
        statement: `The numbers are capacities. What is the largest total flow from ${graph.source} to ${graph.target}?`,
        ...numeric(
          value,
          out === value
            ? {}
            : {
                [out]: `${out} is what can leave ${graph.source}. Further on, edges with less capacity limit the flow.`,
              },
        ),
        hints: [
          "Send flow along a path, as much as its smallest remaining capacity allows, and repeat. Flow may also be sent back along an edge.",
          "Every set of vertices with the source and without the target gives an upper bound: the capacities of the edges that leave it.",
          "Look for a set whose leaving edges are all full. Then no more flow is possible.",
        ],
        explanation: `The maximum flow is ${value}. The edges that leave {${side.join(", ")}} have a total capacity of ${value}, so no flow can be larger.`,
      };
    },
  },
  {
    id: "minimum-cut",
    title: "Cut the network",
    category: "Network flow",
    difficulty: "Advanced",
    objective: "Find a minimum cut by naming the vertices on the side of the source.",
    related: ["edmonds-karp"],
    create: (seed) => {
      const graph = network(seed);
      const { value, side } = edmondsKarp.run({ graph }, silentRecorder);
      const ids = graph.graph.vertices.map((v) => v.id);
      return {
        ...networkFigure(graph),
        statement: `Choose a set of vertices that contains ${graph.source} but not ${graph.target}, so that the edges leaving the set have the smallest possible total capacity.`,
        kind: "text",
        format: "Vertices on the side of the source, for example A, B",
        solution: [...side].sort(compareLabels).join(", "),
        check: (answer) => {
          const given = new Set(readList(answer.toUpperCase()));
          const unknown = [...given].find((v) => !ids.includes(v));
          if (given.size === 0 || unknown !== undefined)
            return wrong(`Enter vertices from ${formatList(ids)}.`);
          if (!graph.source || !given.has(graph.source))
            return wrong(`The set has to contain ${graph.source}.`);
          if (graph.target && given.has(graph.target))
            return wrong(`The set must not contain ${graph.target}.`);
          const capacity = graph.graph.edges
            .filter((e) => given.has(e.source) && !given.has(e.target))
            .reduce((sum, e) => sum + e.weight, 0);
          return capacity === value
            ? right(`The cut has a capacity of ${value}. No cut is smaller.`)
            : wrong(`This cut has a capacity of ${capacity}. A smaller cut exists.`);
        },
        hints: [
          "The smallest cut is as large as the maximum flow.",
          `The maximum flow in this network is ${value}.`,
          `Find a maximum flow. Then collect every vertex that ${graph.source} can still reach over edges with capacity left.`,
        ],
        explanation: `Only edges from the set to the rest count, not edges that lead back into it. {${side.join(", ")}} has leaving edges with a total capacity of ${value}, which equals the maximum flow.`,
      };
    },
  },
  {
    id: "find-every-match",
    title: "Every occurrence",
    category: "Strings",
    difficulty: "Beginner",
    objective: "Find all positions of a pattern, including overlapping ones.",
    related: ["naive-string-matching", "knuth-morris-pratt", "z-algorithm"],
    create: (seed) => {
      const { text, pattern } = pair(seed);
      const found = knuthMorrisPratt.run({ text, pattern }, silentRecorder);
      return {
        views: [textFigure("Text", text), textFigure("Pattern", pattern)],
        statement: `At which indices does ${pattern} start in ${text}? The first index is 0, and occurrences may overlap.`,
        ...numberList(found),
        format: "All start indices from left to right",
        hints: [
          "After a match, the next one can start one place later.",
          `The pattern occurs ${found.length} ${found.length === 1 ? "time" : "times"}.`,
          `Go to every ${pattern[0]} in the text and compare the ${pattern.length} characters from there.`,
        ],
        explanation: `${pattern} starts at ${formatList(found.map(String))}. Skipping ahead by the whole pattern after a match would miss overlapping occurrences.`,
      };
    },
  },
  {
    id: "prefix-function",
    title: "Build the prefix function",
    category: "Strings",
    difficulty: "Advanced",
    objective: "Compute the table that lets Knuth-Morris-Pratt move the pattern.",
    related: ["knuth-morris-pratt"],
    create: (seed) => {
      const half = sampleWord(seed, 3, "AB");
      const pattern = half + half.slice(0, 2) + sampleWord(seed + 77, 2, "ABC");
      const pi = [...pattern].map((_, i) => {
        const part = pattern.slice(0, i + 1);
        let k = i;
        while (k > 0 && part.slice(0, k) !== part.slice(-k)) k--;
        return k;
      });
      return {
        views: [textFigure("Pattern", pattern)],
        statement: `For every index i of ${pattern}, give the length of the longest proper prefix that is also a suffix of the characters from 0 to i.`,
        ...numberList(pi),
        hints: [
          "Proper means shorter than the part itself, so the first value is always 0.",
          `The last value is ${pi.at(-1)}.`,
          "Try to extend the previous value by one character. If that fails, continue with the next shorter prefix.",
        ],
        explanation: `The values are ${pi.join(", ")}. After a mismatch, they say how many characters already match again when the pattern moves.`,
      };
    },
  },
  {
    id: "complete-the-queens",
    title: "Complete the board",
    category: "Backtracking",
    difficulty: "Intermediate",
    objective: "Place queens so that none attacks another.",
    related: ["n-queens"],
    create: (seed) => {
      const size = 5 + (Math.abs(seed) % 2);
      const all = nQueens.run({ size, goal: "all" }, silentRecorder);
      const reference = all[randomInt(createRandom(seed), 0, all.length - 1)] ?? [];
      const first = reference[0] ?? 0;
      return {
        views: [
          {
            kind: "table",
            title: "Board",
            slot: "stage",
            corner: "",
            columns: Array.from({ length: size }, (_, c) => String(c + 1)),
            rows: Array.from({ length: size }, (_, r) => ({
              label: `Row ${r + 1}`,
              cells: Array.from({ length: size }, (_, c) => ({
                value: r === 0 && c === first ? "♛" : "",
              })),
            })),
          },
        ],
        statement: `The queen in row 1 stands in column ${first + 1}. Place one queen in every other row, so that no two share a column or a diagonal.`,
        kind: "text",
        format: `The column of the queen in every row, for example ${Array.from({ length: size }, (_, c) => c + 1).join(", ")}`,
        solution: reference.map((c) => c + 1).join(", "),
        check: (answer) => {
          const given = readNumbers(answer);
          if (!given || given.length !== size || given.some((c) => c < 1 || c > size))
            return wrong(`Enter ${size} columns from 1 to ${size}, one for every row.`);
          if (given[0] !== first + 1)
            return wrong(`The queen in row 1 has to stay in column ${first + 1}.`);
          for (let a = 0; a < size; a++)
            for (let b = a + 1; b < size; b++) {
              const apart = Math.abs((given[a] ?? 0) - (given[b] ?? 0));
              if (apart === 0) return wrong(`Rows ${a + 1} and ${b + 1} use the same column.`);
              if (apart === b - a)
                return wrong(`The queens in rows ${a + 1} and ${b + 1} share a diagonal.`);
            }
          return right("No queen attacks another.");
        },
        hints: [
          "Place queens row by row. If a row has no free square, move the queen in the row before it.",
          `In row 2, columns ${formatList(
            Array.from({ length: size }, (_, c) => c)
              .filter((c) => Math.abs(c - first) > 1)
              .map((c) => String(c + 1)),
          )} are not attacked by the first queen.`,
          `One solution has its second queen in column ${(reference[1] ?? 0) + 1}.`,
        ],
        explanation: `One solution is ${reference.map((c) => c + 1).join(", ")}. Backtracking finds it by leaving every partial board on which a row has no free square.`,
      };
    },
  },
  {
    id: "count-the-search-tree",
    title: "Size of a search tree",
    category: "Backtracking",
    difficulty: "Intermediate",
    objective: "Count the calls of a recursion that decides about one element at a time.",
    related: ["subset-generation", "permutation-generation"],
    create: (seed) => {
      const n = randomInt(createRandom(seed), 3, 8);
      const calls = 2 ** (n + 1) - 1;
      return {
        views: [
          arrayFigure(
            Array.from({ length: n }, (_, i) => i + 1),
            "Elements",
          ),
        ],
        statement: `A recursive function lists all subsets of ${n} elements. Each call either includes or excludes the next element, and a call without elements left records a subset. How often is the function called, including the first call?`,
        ...numeric(calls, {
          [2 ** n]: `${2 ** n} is the number of subsets, so only the last level of the tree.`,
        }),
        hints: [
          "Draw the calls as a tree. Every call with elements left makes two more.",
          `The tree has ${n + 1} levels, and the last one has ${2 ** n} calls.`,
          "Add up the levels: 1 + 2 + 4 and so on.",
        ],
        explanation: `The levels have 1, 2, 4, … and ${2 ** n} calls, which is ${calls} together, or 2^${n + 1} − 1.`,
      };
    },
  },
];
