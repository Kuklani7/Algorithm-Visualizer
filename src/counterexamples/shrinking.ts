/** Ways to make a value simpler, shared by the problems. */
import type { GraphInput } from "@/types/graph";
import type { Row } from "@/types/input";
import { removeEdge, removeVertex, setEdgeWeight } from "@/utils/graph";

export function* withoutOne<T>(items: readonly T[]): Generator<T[]> {
  for (let i = 0; i < items.length; i++) yield items.filter((_, j) => j !== i);
}

/** Smaller numbers between `min` and `n`: the smallest, halfway, one less. */
export function smaller(n: number, min: number): number[] {
  return n <= min ? [] : [...new Set([min, Math.floor((n + min) / 2), n - 1])].filter((x) => x < n);
}

export function* simplerNumbers(values: readonly number[], min: number): Generator<number[]> {
  for (const [i, value] of values.entries())
    for (const next of smaller(value, min)) yield values.map((v, j) => (j === i ? next : v));
}

export function* simplerRows(
  rows: readonly Row[],
  limits: Readonly<Record<string, number>>,
): Generator<Row[]> {
  yield* withoutOne(rows);
  for (const [i, row] of rows.entries())
    for (const [key, min] of Object.entries(limits))
      for (const next of smaller(row[key] ?? min, min))
        yield rows.map((r, j) => (j === i ? { ...r, [key]: next } : r));
}

export function* simplerGraphs(input: GraphInput): Generator<GraphInput> {
  const { graph, source, target } = input;
  for (const v of graph.vertices)
    if (v.id !== source && v.id !== target) yield { ...input, graph: removeVertex(graph, v.id) };
  for (const e of graph.edges) yield { ...input, graph: removeEdge(graph, e.id) };
  for (const e of graph.edges) {
    const towardsZero =
      e.weight < 0 ? [-1, Math.ceil(e.weight / 2), e.weight + 1] : smaller(e.weight, 1);
    for (const weight of new Set(towardsZero))
      if (Math.abs(weight) < Math.abs(e.weight) && weight !== 0)
        yield { ...input, graph: setEdgeWeight(graph, e.id, weight) };
  }
}

export const sum = (values: readonly number[]) => values.reduce((a, b) => a + Math.abs(b), 0);
