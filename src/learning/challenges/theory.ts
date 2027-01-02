import * as searches from "@/benchmark/raw/searches";
import * as sorts from "@/benchmark/raw/sorts";
import { generateNumbers, generateSearch } from "@/benchmark/datasets";
import { createOps } from "@/benchmark/types";
import { getProblem } from "@/counterexamples/problems";
import { inputProblem } from "@/counterexamples/search";
import type { Values } from "@/types/input";
import {
  choice,
  readNumbers,
  right,
  tableFigure,
  wrong,
  type Challenge,
  type Check,
  type Instance,
} from "./types";

/** Checks an input of the user with the judge of the counterexample lab. */
function counterexample(
  problemId: string,
  strategyId: string,
  parse: (answer: string) => Values | string,
  solution: string,
): Pick<Instance, "kind" | "check" | "solution"> {
  return {
    kind: "text",
    solution,
    check: (answer): Check => {
      const problem = getProblem(problemId);
      const strategy = problem?.strategies.find((s) => s.id === strategyId);
      if (!problem || !strategy) throw new Error(`${problemId} does not exist.`);
      const values = parse(answer);
      if (typeof values === "string") return wrong(values);
      const invalid = inputProblem(problem, strategy, values);
      if (invalid) return wrong(invalid);
      const verdict = problem.judge(strategyId, values);
      return verdict
        ? right(
            `This is a counterexample. ${strategy.name}: ${verdict.flawed}. Optimal: ${verdict.reference}.`,
          )
        : wrong("The strategy gives the right result on this input. Try another one.");
    },
  };
}
const parts = (answer: string) => answer.split(/[/|:]/).map((p) => p.trim());

const GROWTH = [
  ["Constant", "1"],
  ["Logarithmic", "log n"],
  ["Linear", "n"],
  ["Linearithmic", "n log n"],
  ["Quadratic", "n²"],
] as const;

export const THEORY_CHALLENGES: readonly Challenge[] = [
  {
    id: "count-loops",
    title: "Read the loops",
    category: "Complexity",
    difficulty: "Beginner",
    objective: "Find the running time of nested loops.",
    related: ["bubble-sort", "binary-search"],
    create: (seed) => {
      const cases = [
        {
          code: ["for i ← 1 to n", "  for j ← 1 to i", "    work"],
          correct: 4,
          state: "The inner loop runs 1, 2, 3, … and finally n times.",
          why: "1 + 2 + … + n = n(n + 1)/2, and constant factors do not matter.",
        },
        {
          code: ["i ← n", "while i > 1", "  work", "  i ← ⌊i / 2⌋"],
          correct: 1,
          state: "With n = 16, i takes the values 16, 8, 4 and 2.",
          why: "The value can be halved about log₂ n times before it reaches 1.",
        },
        {
          code: ["for i ← 1 to n", "  j ← n", "  while j > 1", "    work; j ← ⌊j / 2⌋"],
          correct: 3,
          state: "The outer loop runs n times, and the inner one halves j each time.",
          why: "Each of the n rounds takes about log₂ n steps.",
        },
        {
          code: ["for i ← 1 to n", "  for j ← 1 to 10", "    work"],
          correct: 2,
          state: "The inner loop always runs 10 times, whatever n is.",
          why: "10n grows like n, because constant factors do not matter.",
        },
      ];
      const c = cases[seed % cases.length];
      if (!c) throw new Error("There is no such case.");
      return {
        views: [
          {
            kind: "text",
            title: "Program",
            slot: "stage",
            segments: [{ text: c.code.join("\n") }],
          },
        ],
        statement: "How often does this program do its work, as n grows?",
        ...choice(
          GROWTH.map(([name, formula], i) => [
            `${name}, Θ(${formula})`,
            i === c.correct ? c.why : `${formula} does not match the number of rounds.`,
          ]),
          c.correct,
        ),
        hints: [
          "Count how often the innermost line runs, then drop constant factors and smaller terms.",
          c.state,
          "Write the count as a sum or a product and simplify it.",
        ],
        explanation: c.why,
      };
    },
  },
  {
    id: "doubling",
    title: "Twice the size",
    category: "Complexity",
    difficulty: "Intermediate",
    objective: "Recognize a growth rate from counted operations.",
    related: ["merge-sort", "insertion-sort", "binary-search", "linear-search"],
    create: (seed) => {
      const sizes = [256, 512, 1024, 2048];
      const sort = (run: typeof sorts.merge) => (n: number) => {
        const ops = createOps();
        run(generateNumbers(n, { distribution: "random", density: 0, seed }), ops);
        return ops.comparisons;
      };
      const search = (run: typeof searches.binary) => (n: number) => {
        const ops = createOps();
        run(generateSearch(n, { distribution: "missing", density: 0, seed }), ops);
        return ops.comparisons;
      };
      const cases = [
        { count: sort(sorts.insertion), correct: 4, name: "insertion sort" },
        { count: sort(sorts.merge), correct: 3, name: "merge sort" },
        { count: search(searches.binary), correct: 1, name: "binary search" },
        { count: search(searches.linear), correct: 2, name: "linear search" },
      ];
      const c = cases[seed % cases.length];
      if (!c) throw new Error("There is no such case.");
      const counts = sizes.map(c.count);
      const factors = counts.slice(1).map((x, i) => (x / (counts[i] ?? 1)).toFixed(2));
      return {
        views: [
          tableFigure("Counted comparisons", "n", sizes.map(String), [["Comparisons", counts]]),
        ],
        statement:
          "An algorithm ran on inputs of four sizes, and its comparisons were counted. Which growth fits best?",
        ...choice(
          GROWTH.slice(1).map(([name, formula], i) => [
            `${name}, ${formula}`,
            i + 1 === c.correct
              ? `The counts come from ${c.name}.`
              : `${formula} would grow by another factor when n doubles.`,
          ]),
          c.correct - 1,
        ),
        hints: [
          "Look at what happens to the count when n doubles.",
          `From one size to the next, the count grows by the factors ${factors.join(", ")}.`,
          "A factor of 2 means linear, a little more than 2 means n log n, and 4 means quadratic. If a constant is added instead, the growth is logarithmic.",
        ],
        explanation: `These are real counts of ${c.name}. They fit the theory, but four measurements are evidence and not a proof.`,
      };
    },
  },
  {
    id: "recurrences",
    title: "Divide, conquer, count",
    category: "Complexity",
    difficulty: "Advanced",
    objective: "Solve the recurrence of a recursive algorithm.",
    related: ["merge-sort", "binary-search", "quick-sort"],
    create: (seed) => {
      const cases = [
        {
          text: "T(n) = 2 T(n/2) + n",
          correct: 3,
          state: "Every level of the recursion does n work in total.",
          why: "There are log₂ n levels with n work each. This is merge sort.",
        },
        {
          text: "T(n) = T(n/2) + 1",
          correct: 1,
          state: "Every level does constant work on one half.",
          why: "There are log₂ n levels with constant work. This is binary search.",
        },
        {
          text: "T(n) = T(n − 1) + n",
          correct: 4,
          state: "The levels do n, n − 1, n − 2, … work.",
          why: "The sum n + (n − 1) + … + 1 is quadratic. This is quick sort when every pivot is the smallest or largest value.",
        },
        {
          text: "T(n) = T(n/2) + n",
          correct: 2,
          state: "The levels do n, n/2, n/4, … work.",
          why: "n + n/2 + n/4 + … is less than 2n. This is what quick select needs when every pivot is in the middle.",
        },
      ];
      const c = cases[seed % cases.length];
      if (!c) throw new Error("There is no such case.");
      return {
        views: [{ kind: "text", title: "Recurrence", slot: "stage", segments: [{ text: c.text }] }],
        statement: "How does T(n) grow?",
        ...choice(
          GROWTH.slice(1).map(([name, formula], i) => [
            `${name}, Θ(${formula})`,
            i + 1 === c.correct ? c.why : `Add up the work of all levels. It is not ${formula}.`,
          ]),
          c.correct - 1,
        ),
        hints: [
          "Draw the recursion as a tree and add up the work on each level.",
          c.state,
          "Count the levels and add their work.",
        ],
        explanation: c.why,
      };
    },
  },
  {
    id: "break-greedy-coins",
    title: "Break the cashier",
    category: "Counterexamples",
    difficulty: "Intermediate",
    objective: "Find coins for which taking the largest one first is not optimal.",
    related: ["coin-change"],
    create: () => ({
      views: [],
      statement:
        "A cashier always gives the largest coin that still fits. Find coins and an amount for which this takes more coins than necessary.",
      format: "Coins, a slash, then the amount, for example 1 5 10 / 12",
      ...counterexample(
        "coins",
        "largest",
        (answer) => {
          const [coins, amount] = parts(answer).map(readNumbers);
          return coins && amount?.length === 1
            ? { coins, amount: amount[0] ?? 0 }
            : "Write the coins, a slash and the amount, for example 1 5 10 / 12.";
        },
        "1 3 4 / 6",
      ),
      hints: [
        "The largest coin should leave a rest that is awkward to pay.",
        "Two coins of middle size should add up to the amount exactly.",
        "Try a coin c, an amount of 2c, and a third coin that is slightly larger than c.",
      ],
      explanation:
        "With the coins 1, 3 and 4, the amount 6 is 3 + 3, but the largest coin first gives 4 + 1 + 1.",
    }),
  },
  {
    id: "break-binary-search",
    title: "Lost in plain sight",
    category: "Counterexamples",
    difficulty: "Beginner",
    objective: "Show why binary search needs a sorted array.",
    related: ["binary-search", "linear-search"],
    create: () => ({
      views: [],
      statement:
        "Find an array that contains its target, although binary search reports that it is missing.",
      format: "Values, a slash, then the target, for example 1 2 3 / 2",
      ...counterexample(
        "unsorted-search",
        "binary",
        (answer) => {
          const [values, target] = parts(answer).map(readNumbers);
          return values && target?.length === 1
            ? { values, target: target[0] ?? 0 }
            : "Write the values, a slash and the target, for example 1 2 3 / 2.";
        },
        "3 1 2 / 3",
      ),
      hints: [
        "Binary search drops one side after every comparison. Put the target on that side.",
        "With three values, the middle one is checked first.",
        "Choose a middle value smaller than the target, and put the target on the left.",
      ],
      explanation:
        "In 3, 1, 2 the middle value 1 is smaller than 3, so the left side is dropped. The target 3 was there.",
    }),
  },
  {
    id: "break-earliest-start",
    title: "The early bird loses",
    category: "Counterexamples",
    difficulty: "Intermediate",
    objective: "Show that choosing the earliest start is not optimal.",
    related: ["interval-scheduling"],
    create: () => ({
      views: [],
      statement:
        "A planner always accepts the activity that starts first. Find activities for which another plan contains more of them.",
      format: "Start and end of each activity, for example 0-4, 2-6, 5-9",
      ...counterexample(
        "intervals",
        "start",
        (answer) => {
          const list = [...answer.matchAll(/(\d+)\s*[-–]\s*(\d+)/g)];
          return list.length > 0
            ? { intervals: list.map((m) => ({ start: Number(m[1]), end: Number(m[2]) })) }
            : "Write activities as start and end, for example 0-4, 2-6, 5-9.";
        },
        "0-10, 1-3, 4-7",
      ),
      hints: [
        "The activity that starts first can also be the longest one.",
        "Three activities are enough.",
        "Let the first one overlap two others that do not overlap each other.",
      ],
      explanation:
        "The activity from 0 to 10 starts first and blocks the two from 1 to 3 and from 4 to 7.",
    }),
  },
  {
    id: "break-ratio-knapsack",
    title: "The best ratio is not enough",
    category: "Counterexamples",
    difficulty: "Advanced",
    objective: "Show that the greedy rule for the fractional knapsack fails for whole items.",
    related: ["knapsack", "fractional-knapsack"],
    create: () => ({
      views: [],
      statement:
        "Taking items by the largest ratio of value to weight is optimal when items can be cut. Find whole items and a capacity for which it is not optimal.",
      format: "Weight and value of each item, a slash, then the capacity, for example 1:1 2:3 / 3",
      ...counterexample(
        "knapsack",
        "ratio",
        (answer) => {
          const [left, capacity] = answer.split("/");
          const items = [...(left ?? "").matchAll(/(\d+)\s*:\s*(\d+)/g)];
          const limit = readNumbers(capacity ?? "");
          return items.length > 0 && limit?.length === 1
            ? {
                items: items.map((m) => ({ weight: Number(m[1]), value: Number(m[2]) })),
                capacity: limit[0] ?? 0,
              }
            : "Write weight:value for each item, a slash and the capacity, for example 1:1 2:3 / 3.";
        },
        "1:2 3:3 / 3",
      ),
      hints: [
        "A small item with a great ratio can waste the space that a larger item needs.",
        "Two items are enough.",
        "Let the large item fill the capacity exactly, and give the small one a better ratio but a low value.",
      ],
      explanation:
        "With items 1:2 and 3:3 and capacity 3, the ratio picks the first item for a value of 2. The second one alone is worth 3.",
    }),
  },
];
