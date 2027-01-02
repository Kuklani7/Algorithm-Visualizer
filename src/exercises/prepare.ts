/** Turns the description of an exercise into something that can be shown and answered. */
import { getEntry } from "@/algorithms/catalog";
import { bellmanFord, kruskal, topologicalSort } from "@/algorithms/graph";
import { loadAlgorithm } from "@/algorithms/loaders";
import { graphField } from "@/algorithms/shared/graph-trace";
import { getProblem } from "@/counterexamples/problems";
import { inputProblem } from "@/counterexamples/search";
import { execute } from "@/engine/execute";
import { silentRecorder } from "@/engine/recorder";
import { figure, referenceOrder, traversalProblem } from "@/learning/challenges/graphs";
import { right, wrong, type Check } from "@/learning/challenges/types";
import type { Figure, Option } from "@/learning/question";
import { parseValue, parseValues, SessionError } from "@/session/values";
import type { GraphInput } from "@/types/graph";
import type { Fields, Values } from "@/types/input";
import type { TableView } from "@/types/view";
import { formatList } from "@/utils/format";
import { buildAdjacencyList, createEdge } from "@/utils/graph";
import { createRandom, shuffle } from "@/utils/random";
import {
  checkPath,
  checkRequirements,
  checkSpanningTree,
  describeRequirements,
  readVertices,
  topologicalProblem,
  withNames,
} from "./graph-checks";
import { GROWTH_OPTIONS, type Task, type TaskOf } from "./schema";

export type AnswerInput =
  | { readonly kind: "text"; readonly format: string }
  | { readonly kind: "options"; readonly options: readonly Option[] }
  /** Cells are named "row:column". */
  | { readonly kind: "cells"; readonly view: TableView; readonly cells: readonly string[] }
  | { readonly kind: "input"; readonly fields: Fields; readonly initial: Values };
export type Answer = string | Values;

export interface PreparedExercise {
  readonly question: string;
  /** Conditions or statements that belong to the question. */
  readonly points?: readonly string[];
  readonly code?: string;
  readonly figure: Figure | null;
  readonly input: AnswerInput;
  readonly check: (answer: Answer) => Check;
  readonly solution: string;
}

const weightedField = (needsTarget: boolean) =>
  graphField(
    { graph: { directed: false, vertices: [], edges: [] }, source: null, target: null },
    { weighted: true, needsSource: true, needsTarget },
  );
const readGraph = (raw: unknown): GraphInput => {
  const input = parseValue(weightedField(true), raw) as GraphInput;
  if (input.graph.vertices.length < 2) throw new SessionError("The graph needs two vertices.");
  return withNames(input);
};
const asText = (answer: Answer) => (typeof answer === "string" ? answer : "");
const fail = (message: string): never => {
  throw new SessionError(message);
};

function traversal({ algorithm, graph: raw }: TaskOf<"traversal">): PreparedExercise {
  const input = readGraph(raw);
  const { graph, source } = input;
  const all = graph.vertices.map((v) => v.id);
  const isTopological = algorithm === "topological-sort";
  let expected = all;
  let solution: string;
  if (isTopological) {
    if (!graph.directed) fail("A topological order needs a directed graph.");
    const { order } = topologicalSort.run({ graph: input }, silentRecorder);
    if (order.length !== all.length) fail("The graph has a cycle, so it has no topological order.");
    solution = order.join(", ");
  } else {
    if (!source) fail("Choose a start vertex.");
    const neighbors = buildAdjacencyList(graph);
    const reached = new Set([source ?? ""]);
    for (const u of reached) for (const { vertex } of neighbors.get(u) ?? []) reached.add(vertex);
    expected = [...reached];
    solution = referenceOrder(algorithm as "bfs" | "dfs", input);
  }
  return {
    question: isTopological
      ? "Write down an order of all vertices in which every edge points from an earlier vertex to a later one."
      : `Write down an order in which ${algorithm === "bfs" ? "breadth-first" : "depth-first"} search can discover the vertices, starting at ${source}.`,
    figure: figure(input, { showsSource: !isTopological }),
    input: { kind: "text", format: "Vertices separated by commas, for example A, B, C" },
    solution,
    check: (answer) => {
      const order = readVertices(graph, asText(answer));
      if (typeof order === "string") return wrong(order);
      if (new Set(order).size !== order.length) return wrong("A vertex appears twice.");
      const extra = order.find((v) => !expected.includes(v));
      if (extra) return wrong(`${extra} cannot be reached from ${source}.`);
      const missing = expected.filter((v) => !order.includes(v));
      if (missing.length > 0)
        return wrong(`${formatList(missing)} ${missing.length === 1 ? "is" : "are"} missing.`);
      const problem = isTopological
        ? topologicalProblem(graph, order)
        : traversalProblem(algorithm as "bfs" | "dfs", input, order);
      return problem ? wrong(problem) : right("This is a valid order.");
    },
  };
}

function path(raw: unknown): PreparedExercise {
  const input = readGraph(raw);
  const { source, target } = input;
  if (!source || !target || source === target)
    fail("Choose a start and a target that are different.");
  const result = bellmanFord.run({ graph: input }, silentRecorder);
  if (!Number.isFinite(result.dist.get(target ?? "") ?? Infinity) || !result.path)
    fail("The target cannot be reached, or a negative cycle leaves no shortest path.");
  return {
    question: `Write down a path from ${source} to ${target} with the smallest total weight.`,
    figure: figure(input, { isWeighted: true, showsSource: true, showsTarget: true }),
    input: { kind: "text", format: "Vertices in order, for example A, C, F" },
    solution: (result.path ?? []).join(", "),
    check: (answer) => checkPath(input, asText(answer)),
  };
}

function spanningTree(raw: unknown): PreparedExercise {
  const given = readGraph(raw);
  if (given.graph.directed) fail("A spanning tree needs an undirected graph.");
  const { edges } = kruskal.run({ graph: given }, silentRecorder);
  if (edges.length !== given.graph.vertices.length - 1)
    fail("The graph is not connected, so it has no spanning tree.");
  return {
    question: "Write down the edges of a minimum spanning tree.",
    figure: figure(given, { isWeighted: true }),
    input: { kind: "text", format: "Edges separated by commas, for example A-B, B-D" },
    solution: given.graph.edges
      .filter((e) => edges.includes(e.id))
      .map((e) => `${e.source}-${e.target}`)
      .join(", "),
    check: (answer) => checkSpanningTree(given, asText(answer)),
  };
}

async function run(algorithm: TaskOf<"table">["algorithm"], raw: Record<string, unknown>) {
  const code = await loadAlgorithm(algorithm);
  const values = parseValues(code.fields, raw);
  const { history, issue } = execute(code, values);
  if (issue) fail(issue.message);
  return { fields: code.fields, values, history };
}

async function table(task: TaskOf<"table">): Promise<PreparedExercise> {
  const { history } = await run(task.algorithm, task.values);
  const view = (history.at(history.length - 1)?.views ?? [])
    .filter((v) => v.kind === "table")
    .sort((a, b) => b.rows.length * b.columns.length - a.rows.length * a.columns.length)[0];
  if (!view) return fail(`${getEntry(task.algorithm).name} does not end with a table.`);
  const filled = view.rows.flatMap((row, r) =>
    row.cells.flatMap((cell, c) => (cell.value === null || cell.value === "" ? [] : [[r, c]])),
  ) as [number, number][];
  const lastRow = Math.max(...filled.map(([r]) => r));
  const hidden = filled.filter(([r, c], i) =>
    task.hide === "half"
      ? (r + c) % 2 === 1
      : task.hide === "last-row"
        ? r === lastRow
        : i === filled.length - 1,
  );
  if (hidden.length === 0) fail("There is no cell to hide.");
  const at = (key: string) => {
    const [r = 0, c = 0] = key.split(":").map(Number);
    return view.rows[r]?.cells[c]?.value ?? "";
  };
  const cells = hidden.map(([r, c]) => `${r}:${c}`);
  const normal = (text: string) =>
    text
      .trim()
      .toLowerCase()
      .replace("-", "−")
      .replace(/^(−?)inf(inity)?$/, "$1∞");
  const isHidden = new Set(cells);
  return {
    question: `Fill in the missing cells of the table that ${getEntry(task.algorithm).name} computes.`,
    figure: null,
    input: {
      kind: "cells",
      cells,
      view: {
        ...view,
        rows: view.rows.map((row, r) => ({
          ...row,
          cells: row.cells.map(({ value }, c) => ({
            value: isHidden.has(`${r}:${c}`) ? null : value,
          })),
        })),
      },
    },
    solution: cells.map(at).join(", "),
    check: (answer) => {
      const given = typeof answer === "string" ? {} : answer;
      const wrongCells = cells.filter(
        (key) => normal(String(given[key] ?? "")) !== normal(at(key)),
      );
      if (wrongCells.length === 0) return right("Every cell is correct.");
      const [r = 0, c = 0] = (wrongCells[0] ?? "0:0").split(":").map(Number);
      return wrong(
        `${wrongCells.length} of ${cells.length} ${cells.length === 1 ? "cell" : "cells"} ${wrongCells.length === 1 ? "is" : "are"} not correct yet. Look at row ${view.rows[r]?.label ?? r}, column ${view.columns[c] ?? c}.`,
      );
    },
  };
}

async function nextOperation(task: TaskOf<"next-operation">): Promise<PreparedExercise> {
  const { fields, values, history } = await run(task.algorithm, task.values);
  const shown = history.at(task.step);
  const next = history.summaries[task.step + 1];
  if (!shown || !next)
    return fail(`Choose a step before the last one. This execution has ${history.length} steps.`);
  const names = [...new Set(history.summaries.map((s) => s.op))].filter((op) => op !== next.op);
  if (names.length === 0) fail("This execution has only one kind of operation.");
  const offered = shuffle(
    [next.op, ...shuffle(names, createRandom(task.step + 1)).slice(0, 3)],
    createRandom(task.step + 7),
  );
  const graphEntry = Object.entries(fields).find(([, f]) => f.type === "graph");
  const field = graphEntry?.[1].type === "graph" ? graphEntry[1] : null;
  return {
    question: `This is step ${task.step + 1} of ${getEntry(task.algorithm).name}. What does the algorithm do next?`,
    points: [shown.text],
    figure: {
      views: shown.views,
      ...(graphEntry &&
        field && {
          graph: values[graphEntry[0]] as GraphInput,
          isWeighted: field.weighted,
          showsSource: field.needsSource,
          showsTarget: field.needsTarget,
        }),
    },
    input: { kind: "options", options: offered.map((op) => ({ value: op, label: op })) },
    solution: `${next.op}. ${next.text}`,
    check: (answer) =>
      answer === next.op
        ? right(next.text)
        : wrong(`${asText(answer)} is not the next operation in this state.`),
  };
}

function findError({ statements }: TaskOf<"find-error">): PreparedExercise {
  const mistakes = statements.flatMap((s, i) => (s.isWrong ? [i] : []));
  if (mistakes.length === 0) fail("Mark at least one statement as wrong.");
  if (mistakes.length === statements.length) fail("At least one statement has to be right.");
  return {
    question:
      mistakes.length === 1
        ? "Exactly one of these statements is wrong. Which one?"
        : `${mistakes.length} of these statements are wrong. Choose one of them.`,
    figure: null,
    input: {
      kind: "options",
      options: statements.map((s, i) => ({ value: String(i), label: `${i + 1}. ${s.text}` })),
    },
    solution: mistakes.map((i) => `${i + 1}. ${statements[i]?.text}`).join(" "),
    check: (answer) =>
      mistakes.includes(Number(asText(answer) || -1))
        ? right("This statement is wrong.")
        : wrong("This statement is true."),
  };
}

function counterexample(task: TaskOf<"counterexample">): PreparedExercise {
  const problem = getProblem(task.problem);
  const strategy = problem?.strategies.find((s) => s.id === task.strategy);
  if (!problem || !strategy) return fail("This strategy does not exist here.");
  const example = problem.examples.find(
    (e) => !e.strategies || e.strategies.includes(strategy.id),
  )?.values;
  const initial = parseValues(problem.fields, {});
  return {
    question: `Find an input on which this strategy fails: ${strategy.name}.`,
    points: [problem.question, strategy.idea],
    figure: null,
    input: { kind: "input", fields: problem.fields, initial },
    solution: example ? problem.describe(example) : "",
    check: (answer) => {
      if (typeof answer === "string") return wrong("Enter an input.");
      const invalid = inputProblem(problem, strategy, answer);
      if (invalid) return wrong(invalid);
      const verdict = problem.judge(strategy.id, answer);
      return verdict
        ? right(
            `This is a counterexample. ${strategy.name}: ${verdict.flawed}. ${problem.reference.name}: ${verdict.reference}.`,
          )
        : wrong("The strategy does well on this input. Try another one.");
    },
  };
}

const complexity = ({ code, correct }: TaskOf<"complexity">): PreparedExercise => ({
  question: "What is the running time in the worst case?",
  code,
  figure: null,
  input: { kind: "options", options: GROWTH_OPTIONS.map((g) => ({ value: g, label: g })) },
  solution: correct,
  check: (answer) => {
    if (answer === correct) return right(`${correct} is the tight bound.`);
    const [given, at] = [answer, correct].map((g) =>
      (GROWTH_OPTIONS as readonly Answer[]).indexOf(g),
    );
    return wrong(
      (given ?? 0) > (at ?? 0)
        ? `${asText(answer)} is an upper bound, but a tighter one exists.`
        : `${asText(answer)} is too small for large inputs.`,
    );
  },
});

function construct(task: TaskOf<"construct">): PreparedExercise {
  const needsEndpoints = task.properties.includes("fewest-not-cheapest");
  const conditions = describeRequirements(task);
  if (conditions.length === 0) fail("Ask for at least one property.");
  const example = readGraph(task.example);
  if (example.graph.directed !== task.directed)
    fail(`The example graph has to be ${task.directed ? "directed" : "undirected"}.`);
  const problem = checkRequirements(example, task);
  if (!problem.isCorrect) fail(`The example does not fit. ${problem.message}`);
  const field = graphField(
    {
      graph: {
        directed: task.directed,
        vertices: ["A", "B"].map((id, i) => ({ id, label: id, x: 120 + i * 160, y: 130 })),
        edges: [createEdge("A", "B")],
      },
      source: "A",
      target: needsEndpoints ? "B" : null,
    },
    { weighted: true, needsSource: needsEndpoints, needsTarget: needsEndpoints },
  );
  return {
    question: `Build ${task.directed ? "a directed" : "an undirected"} graph with these properties.`,
    points: conditions,
    figure: null,
    input: { kind: "input", fields: { graph: field }, initial: { graph: field.default } },
    solution: example.graph.edges.map((e) => `${e.source} ${e.target} ${e.weight}`).join(", "),
    check: (answer) => {
      if (typeof answer === "string") return wrong("Build a graph.");
      const input = withNames(answer.graph as GraphInput);
      return input.graph.directed === task.directed
        ? checkRequirements(input, task)
        : wrong(`The graph has to be ${task.directed ? "directed" : "undirected"}.`);
    },
  };
}

/** Throws a `SessionError` that says what has to change when the exercise cannot be used. */
export async function prepareExercise(task: Task): Promise<PreparedExercise> {
  switch (task.type) {
    case "traversal":
      return traversal(task);
    case "path":
      return path(task.graph);
    case "spanning-tree":
      return spanningTree(task.graph);
    case "table":
      return table(task);
    case "next-operation":
      return nextOperation(task);
    case "find-error":
      return findError(task);
    case "counterexample":
      return counterexample(task);
    case "complexity":
      return complexity(task);
    case "construct":
      return construct(task);
  }
}
