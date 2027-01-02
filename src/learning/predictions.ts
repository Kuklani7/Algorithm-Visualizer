/**
 * "Predict the next step". A rule looks at two neighboring steps of a real execution and may
 * turn the second one into a question about the first. The answer is read from the state, so
 * it cannot disagree with what the algorithm does.
 */
import { getEntry, type AlgorithmId } from "@/algorithms/catalog";
import { execute } from "@/engine/execute";
import type { ExecutionHistory } from "@/engine/history";
import type { AlgorithmModule } from "@/types/algorithm";
import type { GraphInput } from "@/types/graph";
import type { Operation, Values } from "@/types/input";
import type { Step } from "@/types/step";
import type { TableView, TreeView, View, ViewKind } from "@/types/view";
import { formatList } from "@/utils/format";
import { sortedVertices } from "@/utils/graph";
import { options, readInteger, YES_NO, type AnswerKind, type Hints, type Option } from "./question";
import { sampleValues } from "./samples";

export interface Question {
  readonly run: number;
  /** The step that is visible while the question is open. */
  readonly step: number;
  readonly kind: AnswerKind;
  readonly prompt: string;
  /** Missing for numbers, which are typed. */
  readonly options?: readonly Option[];
  /** Every answer that is accepted. */
  readonly correct: readonly string[];
  readonly hints: Hints;
  readonly explanation: string;
}
export interface PredictionRun {
  readonly values: Values;
  readonly history: ExecutionHistory;
}
export interface PredictionSession {
  readonly runs: readonly PredictionRun[];
  readonly questions: readonly Question[];
}

type Draft = Omit<Question, "run" | "step" | "explanation"> & { readonly explanation?: string };
type Rule = (before: Step, after: Step, values: Values) => Draft | null;

const viewOf = <K extends ViewKind>(step: Step, kind: K, title?: string) =>
  step.views.find(
    (v): v is Extract<View, { kind: K }> => v.kind === kind && (!title || v.title === title),
  );
const num = (step: Step, name: string) => Number(step.vars?.[name] ?? NaN);
const str = (step: Step, name: string) => String(step.vars?.[name] ?? "");
const numbersIn = (step: Step) =>
  (viewOf(step, "array")?.cells ?? []).map((c) => (c ? Number(c.value) : null));
const vertexOptions = (values: Values) =>
  options(sortedVertices((values.graph as GraphInput).graph).map((v) => v.label));
const queueOf = (step: Step, title: string) =>
  viewOf(step, "sequence", title)?.items.map((i) => i.label) ?? [];

const yesNo = (isTrue: boolean) => ({
  kind: "true or false" as const,
  options: YES_NO,
  correct: [String(isTrue)],
});
const indexQuestion = (step: Step, index: number) => ({
  kind: "array element" as const,
  options: (viewOf(step, "array")?.cells ?? []).flatMap((c, i) =>
    c ? [{ value: String(i), label: `Index ${i}: ${c.value}` }] : [],
  ),
  correct: [String(index)],
});

const TIES = " Ties are broken alphabetically.";

/** The cell of a DP table that is filled by the next step. */
const nextCell: Rule = (before, after) => {
  const table = viewOf(after, "table");
  const old = viewOf(before, "table");
  if (!table || !old) return null;
  for (const [r, row] of table.rows.entries())
    for (const [c, cell] of row.cells.entries()) {
      if (cell.tone !== "current" || cell.value === null) continue;
      const number = readInteger(cell.value);
      if (number === null || old.rows[r]?.cells[c]?.value !== null) continue;
      return {
        kind: "table cell",
        prompt: `Which value goes into row ${row.label}, column ${table.columns[c] ?? ""}?`,
        correct: [String(number)],
        hints: [
          "A cell is computed from smaller problems that are already in the table. The recurrence names them.",
          dependencies(table),
          "Insert the values of those cells into the recurrence and choose as it says.",
        ],
      };
    }
  return null;
};
function dependencies(table: TableView): string {
  const cells = table.rows.flatMap((row) =>
    row.cells.flatMap((cell, c) =>
      cell.tone === "compare" ? [`row ${row.label}, column ${table.columns[c] ?? ""}`] : [],
    ),
  );
  return cells.length > 0
    ? `This cell depends on ${formatList(cells)}.`
    : "This cell depends on the row or cells before it.";
}

const swapNeighbors: Rule = (before, after) => {
  if (after.op !== "Compare") return null;
  const values = numbersIn(before);
  const j = num(after, "j");
  const [a, b] = [values[j], values[j + 1]];
  if (a == null || b == null) return null;
  return {
    ...yesNo(a > b),
    prompt: `Next, indices ${j} and ${j + 1} are compared. Their values are swapped.`,
    hints: [
      "Bubble sort only swaps neighbors that are out of order. Equal values stay, which keeps the sort stable.",
      `Index ${j} holds ${a} and index ${j + 1} holds ${b}.`,
      `Check whether ${a} is larger than ${b}.`,
    ],
  };
};

const traversalSkip = (after: Step) => ({
  hints: [
    "Every vertex is discovered once. An edge to a discovered vertex leads nowhere new.",
    `Look at the list of visited vertices and check whether ${str(after, "v")} is in it.`,
    `If ${str(after, "v")} is in the list, it is skipped.`,
  ] as const,
});

const RULES = {
  bfs: [
    (before, after, values) => {
      if (after.op !== "Dequeue") return null;
      return {
        kind: "vertex",
        prompt: "Which vertex is removed from the queue next?",
        options: vertexOptions(values),
        correct: [str(after, "u")],
        hints: [
          "A queue is first in, first out.",
          `The queue holds ${queueOf(before, "Queue").join(", ")}, with the front on the left.`,
          "Take the vertex at the front, the one that has waited longest.",
        ],
      };
    },
    (before, after) =>
      before.op === "Examine edge" && (after.op === "Discover" || after.op === "Skip")
        ? {
            ...yesNo(after.op === "Discover"),
            prompt: `${str(after, "v")} is added to the queue.`,
            ...traversalSkip(after),
          }
        : null,
  ],
  dfs: [
    (before, after) =>
      before.op === "Examine edge" && (after.op === "Recurse" || after.op === "Skip")
        ? {
            ...yesNo(after.op === "Recurse"),
            prompt: `The search goes deeper into ${str(after, "v")}.`,
            ...traversalSkip(after),
          }
        : null,
    (before, after, values) => {
      if (before.op !== "Complete" || after.op !== "Backtrack") return null;
      return {
        kind: "vertex",
        prompt: `${str(before, "u")} is complete. Which vertex does the search return to?`,
        options: vertexOptions(values),
        correct: [str(after, "u")],
        hints: [
          "Depth-first search returns to the caller, like any recursive function.",
          "Look at the call stack. The finished call is on top.",
          "The answer is the call directly below the top.",
        ],
      };
    },
  ],
  dijkstra: [
    (before, after, values) => {
      if (after.op !== "Extract minimum") return null;
      return {
        kind: "vertex",
        prompt: `Which vertex becomes final next?${TIES}`,
        options: vertexOptions(values),
        correct: [str(after, "u")],
        hints: [
          "The closest vertex that is not final yet cannot be improved any more, as long as no weight is negative.",
          "Compare the tentative distances of the vertices that are not final.",
          "Choose the smallest of these distances.",
        ],
      };
    },
    (before, after) => {
      if (after.op !== "Update distance") return null;
      const [u, v] = [str(after, "u"), str(after, "v")];
      const table = viewOf(before, "table");
      const result = viewOf(after, "table");
      const read = (t: TableView | undefined, name: string) =>
        t?.rows[0]?.cells[t.columns.indexOf(name)]?.value ?? "";
      const value = readInteger(read(result, v));
      if (value === null) return null;
      return {
        kind: "number",
        prompt: `The edge from ${u} to ${v} has weight ${num(after, "w")}. What is the distance of ${v} after it has been relaxed?`,
        correct: [String(value)],
        hints: [
          "Relaxing an edge asks whether the way through it is shorter than the best way known so far.",
          `${u} has distance ${read(table, u)}, and ${v} has distance ${read(table, v)}.`,
          `Add ${num(after, "w")} to the distance of ${u} and keep the smaller value.`,
        ],
      };
    },
  ],
  prim: [
    (before, after) => {
      if (after.op !== "Add edge" && after.op !== "Reject edge") return null;
      return {
        ...yesNo(after.op === "Add edge"),
        prompt: `The edge ${str(after, "u")}–${str(after, "v")} is next in the priority queue. It is added to the tree.`,
        hints: [
          "An edge belongs in the tree only if it reaches a vertex outside of it. Otherwise it closes a cycle.",
          `The tree contains ${formatList(queueOf(before, "Vertices in the tree"))}.`,
          `Check whether both ${str(after, "u")} and ${str(after, "v")} are in the tree.`,
        ],
      };
    },
    (before, after) => {
      const queue = viewOf(before, "sequence", "Priority queue");
      if (after.op !== "Add edge" || !queue || queue.items.length < 2) return null;
      const edge = (label: string) => label.split(":")[0] ?? label;
      // The queue is sorted on screen, so the question is which entry is still useful.
      const first = queue.items.find((i) => i.tone !== "off");
      if (!first || edge(first.label) !== `${str(after, "u")}–${str(after, "v")}`) return null;
      return {
        kind: "edge",
        prompt: `Which edge is added to the tree next?${TIES}`,
        options: options(queue.items.map((i) => edge(i.label))),
        correct: [edge(first.label)],
        hints: [
          "By the cut property, the cheapest edge that leaves the tree is safe.",
          `The tree contains ${formatList(queueOf(before, "Vertices in the tree"))}.`,
          "Choose the cheapest edge with exactly one end in the tree.",
        ],
      };
    },
  ],
  kruskal: [
    (_, after) => {
      if (after.op !== "Accept" && after.op !== "Reject") return null;
      const [a, b] = [str(after, "FIND(u)"), str(after, "FIND(v)")];
      return {
        ...yesNo(after.op === "Accept"),
        prompt: `The edge ${str(after, "u")}–${str(after, "v")} is accepted.`,
        hints: [
          "An edge between two vertices that are already connected would close a cycle.",
          `The representative of ${str(after, "u")} is ${a}, and the representative of ${str(after, "v")} is ${b}.`,
          "Accept the edge exactly when the representatives are different.",
        ],
      };
    },
  ],
  "topological-sort": [
    (before, after, values) => {
      if (after.op !== "Take vertex") return null;
      return {
        kind: "vertex",
        prompt: "Which vertex comes next in the order?",
        options: vertexOptions(values),
        correct: [str(after, "u")],
        hints: [
          "A vertex can be placed once everything that points to it has been placed.",
          `The queue holds ${queueOf(before, "Queue").join(", ")}, with the front on the left.`,
          "Take the vertex at the front of the queue.",
        ],
      };
    },
  ],
  "bubble-sort": [swapNeighbors],
  "selection-sort": [
    (before, after) => {
      if (before.op !== "New position") return null;
      const values = numbersIn(before);
      const i = num(before, "i");
      const rest = values.slice(i).map((v) => v ?? Infinity);
      const smallest = Math.min(...rest);
      const index = i + rest.indexOf(smallest);
      return {
        ...indexQuestion(before, index),
        prompt: `Which element moves to index ${i} at the end of this pass? For equal values, take the first.`,
        hints: [
          "Selection sort finds the smallest remaining value and puts it in the next position.",
          `The values from index ${i} on are ${rest.join(", ")}.`,
          "Find the smallest of them.",
        ],
        explanation: `The smallest remaining value is ${smallest}, and it first appears at index ${index}. ${after.text}`,
      };
    },
  ],
  "insertion-sort": [
    (before, after) => {
      if (after.op !== "Compare") return null;
      const j = num(after, "j");
      const key = num(after, "key");
      const value = numbersIn(before)[j];
      if (value == null) return null;
      return {
        ...yesNo(value > key),
        prompt: `The key ${key} is compared with ${value} at index ${j}. ${value} moves one position to the right.`,
        hints: [
          "Larger values make room for the key. Equal values stay, which keeps the sort stable.",
          `The key is ${key}, and index ${j} holds ${value}.`,
          `Check whether ${value} is larger than ${key}.`,
        ],
      };
    },
  ],
  "merge-sort": [
    (before, after) => {
      if (after.op !== "Merge") return null;
      const k = num(after, "k");
      const value = numbersIn(after)[k];
      if (value == null) return null;
      return {
        kind: "number",
        prompt: `Two sorted halves are being merged. Which value is written to index ${k}?`,
        correct: [String(value)],
        hints: [
          "Merging always takes the smaller of the two front values.",
          "Look at the first value of each half that has not been used yet.",
          `Write the smaller one to index ${k}.`,
        ],
      };
    },
  ],
  "quick-sort": [
    (before, after) => {
      if (after.op !== "Leave on right side" && after.op !== "Move to left side") return null;
      const pivot = num(after, "pivot");
      const j = num(after, "j");
      const value = numbersIn(before)[j];
      if (value == null) return null;
      return {
        ...yesNo(after.op === "Move to left side"),
        prompt: `Index ${j} holds ${value} and the pivot is ${pivot}. ${value} moves to the left side.`,
        hints: [
          "Partitioning collects everything smaller than the pivot on the left.",
          `Compare ${value} with the pivot ${pivot}.`,
          "Only a value that is smaller than the pivot moves to the left side.",
        ],
      };
    },
    (before, after) => {
      if (after.op !== "Place pivot") return null;
      return {
        ...indexQuestion(before, num(after, "i")),
        prompt: `Every value has been compared with the pivot ${num(after, "pivot")}. At which index does the pivot end up?`,
        hints: [
          "The pivot goes between the smaller values and the rest.",
          "Count the values of this range that are smaller than the pivot.",
          "The pivot takes the first index after them.",
        ],
      };
    },
  ],
  "binary-search": [
    (before, after) => {
      if (after.op !== "Check middle") return null;
      const [left, right] = [num(after, "left"), num(after, "right")];
      return {
        ...indexQuestion(before, num(after, "mid")),
        prompt: "Which index is checked next? The middle is rounded down.",
        hints: [
          "Binary search checks the middle of the remaining range.",
          `The range goes from index ${left} to index ${right}.`,
          `Compute (${left} + ${right}) / 2 and round down.`,
        ],
      };
    },
    (before, after) => {
      if (before.op !== "Check middle") return null;
      const value = numbersIn(before)[num(before, "mid")];
      const target = num(before, "target");
      return {
        kind: "multiple choice",
        prompt: `The target is ${target}. What happens next?`,
        options: [
          { value: "left", label: "Drop the left half" },
          { value: "right", label: "Drop the right half" },
          { value: "found", label: "Stop, the target is found" },
        ],
        correct: [
          after.op === "Drop left half"
            ? "left"
            : after.op === "Drop right half"
              ? "right"
              : "found",
        ],
        hints: [
          "In a sorted array, one comparison rules out everything on one side of the middle.",
          `The middle holds ${value}, and the target is ${target}.`,
          "If the middle is too small, everything up to it is too small as well.",
        ],
      };
    },
  ],
  "interval-scheduling": [
    (before, after) => {
      if (before.op !== "Consider") return null;
      const [last, start] = [str(before, "last"), str(before, "start")];
      return {
        ...yesNo(after.op === "Select"),
        prompt: `The interval from ${start} to ${str(before, "end")} is selected.`,
        hints: [
          "Two selected intervals must not overlap. One may start exactly when another ends.",
          last === "−∞"
            ? "Nothing has been selected so far."
            : `The last selected interval ends at ${last}, and this one starts at ${start}.`,
          "Select it if it does not start before that end.",
        ],
      };
    },
  ],
  knapsack: [nextCell],
  "coin-change": [nextCell],
  "longest-common-subsequence": [nextCell],
  "edit-distance": [nextCell],
  "binary-search-tree": [
    (before, after) => {
      const node = (tree: TreeView | undefined) => tree?.nodes.find((n) => n.tone === "compare");
      const next = node(viewOf(after, "tree"));
      const tree = viewOf(before, "tree");
      if (after.op !== "Compare" || !next || !tree) return null;
      const key = num(after, "key");
      return {
        kind: "vertex",
        prompt: `${key} is being inserted. With which key is it compared next?`,
        options: options(tree.nodes.map((n) => Number(n.label)).sort((a, b) => a - b)),
        correct: [next.label],
        hints: [
          "Smaller keys are in the left subtree and larger keys in the right one.",
          `The last comparison was with ${node(tree)?.label ?? "the root"}.`,
          `Go left if ${key} is smaller, and right if it is larger.`,
        ],
      };
    },
  ],
  "binary-heap": [
    (before, after) => {
      if (after.op !== "Compare with parent") return null;
      const values = numbersIn(before);
      const [i, parent] = [num(after, "i"), num(after, "parent")];
      const [value, above] = [values[i], values[parent]];
      if (value == null || above == null) return null;
      return {
        ...yesNo(value < above),
        prompt: `In this min-heap, ${value} at index ${i} changes places with its parent.`,
        hints: [
          "In a min-heap no parent is larger than its children.",
          `The parent of index ${i} is at index ${parent} and holds ${above}.`,
          `Check whether ${value} is smaller than ${above}.`,
        ],
      };
    },
  ],
  "union-find": [
    (before, after) => {
      const forest = viewOf(before, "tree");
      // Asked on the way up, before the root is reached.
      if (before.op !== "Follow parent" || !forest) return null;
      const x = str(before, "x");
      const parent = new Map(
        forest.nodes.flatMap((n) => n.children.map((c) => [c, n.id] as const)),
      );
      let root = x;
      for (let p = parent.get(root); p != null; p = parent.get(root)) root = p;
      return {
        kind: "vertex",
        prompt: `What is the representative of ${x}?`,
        options: options(forest.nodes.map((n) => n.label)),
        correct: [root],
        hints: [
          "The representative is the root of the tree. It is not always the direct parent.",
          `Start at ${x} and follow the arrows upward.`,
          "Stop at the element that is its own parent.",
        ],
        explanation: `Following the parents from ${x} ends at ${root}, which is its own parent. ${after.text}`,
      };
    },
    (before, after) => {
      const table = viewOf(before, "table");
      const result = viewOf(after, "table");
      if (after.op !== "Merge" || !table || !result) return null;
      const roots = (t: TableView) => t.columns.filter((x, i) => t.rows[0]?.cells[i]?.value === x);
      const now = new Set(roots(result));
      const child = roots(table).find((x) => !now.has(x));
      if (child === undefined) return null;
      const root = result.rows[0]?.cells[result.columns.indexOf(child)]?.value ?? "";
      const rank = (x: string) => table.rows[1]?.cells[table.columns.indexOf(x)]?.value ?? "";
      const isTie = rank(root) === rank(child);
      return {
        kind: "vertex",
        prompt: `The trees of ${root} and ${child} are merged by rank. Which one can stay the root?`,
        options: options([root, child].sort((a, b) => Number(a) - Number(b))),
        correct: isTie ? [root, child] : [root],
        hints: [
          "The tree with the smaller rank goes below the other one, so the result stays flat.",
          `The rank of ${root} is ${rank(root)}, and the rank of ${child} is ${rank(child)}.`,
          "The root with the larger rank stays. With equal ranks, either one can.",
        ],
      };
    },
  ],
} satisfies Partial<Record<AlgorithmId, readonly Rule[]>>;

export type PredictableId = keyof typeof RULES;
export const PREDICTABLE = Object.keys(RULES) as PredictableId[];
export const isPredictable = (id: string): id is PredictableId => id in RULES;

export const QUESTIONS_PER_SESSION = 6;

/** Runs the algorithm on a sample and picks questions spread over the whole execution. */
export function createPredictions(
  id: PredictableId,
  module: AlgorithmModule,
  seed: number,
  count = QUESTIONS_PER_SESSION,
): PredictionSession {
  const sample = sampleValues(id, seed);
  if (!sample) throw new Error(`There is no practice input for ${getEntry(id).name}.`);
  // Only the last operation of a data structure is recorded, so every prefix is its own run.
  const log = sample.log as readonly Operation[] | undefined;
  const inputs = log
    ? log.flatMap((o, i) => (o.op === "make" ? [] : [{ ...sample, log: log.slice(0, i + 1) }]))
    : [sample];
  const runs = inputs.flatMap((input): PredictionRun[] => {
    const { history, issue } = execute(module, input);
    if (issue) throw new Error(issue.message);
    return [{ values: input, history }];
  });
  const rules: readonly Rule[] = RULES[id];
  const perRule = rules.map((rule) => {
    const found: Question[] = [];
    runs.forEach(({ history, values }, run) => {
      for (let i = 0; i + 1 < history.length; i++) {
        const [before, after] = [history.at(i), history.at(i + 1)];
        const draft = before && after && rule(before, after, values);
        if (draft)
          found.push({
            explanation: `${after.text}${after.formula ? ` ${after.formula}` : ""}`,
            ...draft,
            run,
            step: i,
          });
      }
    });
    return found;
  });
  // Every kind of question gets its share, and the questions follow the execution.
  const chosen = new Map<string, Question>();
  const share = Math.ceil(count / rules.length);
  for (const found of perRule)
    for (const q of spread(found, share)) chosen.set(`${q.run}/${q.step}`, q);
  for (const q of perRule.flat()) {
    if (chosen.size >= count) break;
    const key = `${q.run}/${q.step}`;
    if (!chosen.has(key)) chosen.set(key, q);
  }
  const questions = [...chosen.values()]
    .sort((a, b) => a.run - b.run || a.step - b.step)
    .slice(0, count);
  return { runs, questions };
}

function spread<T>(items: readonly T[], count: number): T[] {
  if (items.length <= count) return [...items];
  return Array.from({ length: count }, (_, i) => {
    const at = Math.floor(((i + 0.5) * items.length) / count);
    return items[at] as T;
  });
}

export function isCorrect(question: Question, answer: string): boolean {
  const given = question.options ? answer : String(readInteger(answer));
  return question.correct.includes(given);
}
export const showAnswer = ({ correct, options: all }: Question): string =>
  correct.map((c) => all?.find((o) => o.value === c)?.label ?? c).join(" or ");
