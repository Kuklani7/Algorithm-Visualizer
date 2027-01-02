/** Text forms of graphs and operation logs, for places without a drawing canvas. */
import type { Edge, Graph } from "@/types/graph";
import type { Operation, OperationSpec } from "@/types/input";
import { compareLabels, createEdge, findEdge, labelsOf, MAX_LABEL_LENGTH } from "./graph";
import { layoutVertices } from "./graph-layout";

export type Parsed<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly message: string };
const fail = (message: string) => ({ ok: false, message }) as const;

/** One edge per line, e.g. "A B 4". A line with one name is a vertex without edges. */
export function graphToText(graph: Graph, weighted: boolean): string {
  const labels = labelsOf(graph);
  const connected = new Set(graph.edges.flatMap((e) => [e.source, e.target]));
  return [
    ...graph.edges.map((e) =>
      [labels.get(e.source), labels.get(e.target), ...(weighted ? [e.weight] : [])].join(" "),
    ),
    ...graph.vertices.filter((v) => !connected.has(v.id)).map((v) => v.label),
  ].join("\n");
}

export function textToGraph(
  text: string,
  {
    directed,
    weighted,
    maxVertices,
  }: { directed: boolean; weighted: boolean; maxVertices: number },
  previous?: Graph,
): Parsed<Graph> {
  const names = new Set<string>();
  const edges: Edge[] = [];
  const lines = text.split(/[\n,;]+/).map((l) => l.trim());
  for (const [i, line] of lines.entries()) {
    if (line === "") continue;
    const [a = "", b, weight, ...rest] = line.split(/\s*(?:->|→|–|\s)\s*/).filter(Boolean);
    const where = `Line ${i + 1}`;
    if (rest.length > 0) return fail(`${where}: write two vertex names and a weight, e.g. A B 4.`);
    for (const name of b === undefined ? [a] : [a, b]) {
      if (name.length > MAX_LABEL_LENGTH)
        return fail(`${where}: names have at most ${MAX_LABEL_LENGTH} characters.`);
      names.add(name);
    }
    if (b === undefined) continue;
    if (a === b) return fail(`${where}: an edge needs two different vertices.`);
    const value = weight === undefined ? 1 : Number(weight);
    if (!Number.isInteger(value) || Math.abs(value) > 99)
      return fail(`${where}: the weight must be a whole number from -99 to 99.`);
    if (findEdge({ directed, vertices: [], edges }, a, b))
      return fail(`${where}: ${a} and ${b} are already connected.`);
    edges.push(createEdge(a, b, weighted ? value : 1));
  }
  if (names.size > maxVertices)
    return fail(`Use at most ${maxVertices} vertices. This text has ${names.size}.`);
  const sorted = [...names].sort(compareLabels);
  const at = new Map(previous?.vertices.map((v) => [v.label, v]));
  const keepsLayout = at.size === names.size && sorted.every((name) => at.has(name));
  const vertices = keepsLayout
    ? sorted.flatMap((name) => {
        const v = at.get(name);
        return v ? [{ id: name, label: name, x: v.x, y: v.y }] : [];
      })
    : layoutVertices(
        sorted.map((name) => ({ id: name, label: name })),
        edges,
      );
  return { ok: true, value: { directed, vertices, edges } };
}

export function operationsToText(log: readonly Operation[]): string {
  return log.map(({ op, args }) => [op, ...args].join(" ")).join("\n");
}

export function textToOperations(
  text: string,
  specs: readonly OperationSpec[],
): Parsed<Operation[]> {
  const log: Operation[] = [];
  for (const [i, line] of text.split("\n").entries()) {
    const [op, ...words] = line.trim().split(/\s+/).filter(Boolean);
    if (op === undefined) continue;
    const spec = specs.find((s) => s.id === op);
    if (!spec)
      return fail(`Line ${i + 1}: use one of these: ${specs.map((s) => s.id).join(", ")}.`);
    if (words.length !== spec.args.length)
      return fail(`Line ${i + 1}: ${op} takes ${spec.args.length} values.`);
    const args: (string | number)[] = [];
    for (const [j, arg] of spec.args.entries()) {
      const word = words[j] ?? "";
      if (arg.type === "text") {
        args.push(word);
        continue;
      }
      const n = Number(word);
      const min = arg.min ?? -99;
      const max = arg.max ?? 999;
      if (!Number.isInteger(n) || n < min || n > max)
        return fail(`Line ${i + 1}: ${arg.label} must be a whole number from ${min} to ${max}.`);
      args.push(n);
    }
    log.push({ op, args });
  }
  return { ok: true, value: log };
}
