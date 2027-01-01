import {
  EMPTY_GRAPH_ISSUE,
  formatDistance,
  GraphTrace,
  graphField,
} from "@/algorithms/shared/graph-trace";
import { ALL_PAIRS_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { TableCell, TableView } from "@/types/view";

export const floydWarshall = defineAlgorithm({
  pseudocode: [
    "FLOYD-WARSHALL(G)",
    "  D[i][j] ← w(i, j), 0 if i = j, otherwise ∞",
    "  next[i][j] ← j for every edge (i, j)",
    "  for each intermediate vertex k",
    "    for each source i, for each destination j",
    "      if D[i][k] + D[k][j] < D[i][j]",
    "        D[i][j] ← D[i][k] + D[k][j]",
    "        next[i][j] ← next[i][k]",
    "  if D[k][k] < 0: a negative cycle goes through k",
  ],
  legend: [
    ["idle", "Vertex"],
    ["frontier", "Source i, destination j"],
    ["current", "Cell being computed"],
    ["compare", "Intermediate k, dependencies"],
    ["done", "Improved"],
    ["bad", "Undefined"],
  ],
  facts: [
    [
      "State",
      "D[i][j] is the shortest distance from i to j using only the intermediate vertices tried so far.",
    ],
    ["Recurrence", "D[i][j] = min(D[i][j], D[i][k] + D[k][j])"],
  ],
  fields: { graph: graphField(ALL_PAIRS_EXAMPLE, { weighted: true, maxVertices: 8 }) },
  check: ({ graph }) => (graph.graph.vertices.length === 0 ? EMPTY_GRAPH_ISSUE : null),
  run({ graph: input }, recorder) {
    const t = new GraphTrace(input, recorder);
    const n = t.ids.length;
    const range = Array.from({ length: n }, (_, i) => i);
    const names = t.names(t.ids);
    const D = range.map((i) => range.map((j) => (i === j ? 0 : Infinity)));
    const next = range.map(() => range.map((): number | null => null));
    const at = (m: number[][], i: number, j: number) => m[i]?.[j] ?? Infinity;
    const put = <T>(m: T[][], i: number, j: number, value: T) => {
      const row = m[i];
      if (row) row[j] = value;
    };
    const counters = { comparisons: 0, updates: 0 };

    t.ids.forEach((id, i) => {
      for (const { vertex, weight } of t.neighbors(id)) {
        const j = t.ids.indexOf(vertex);
        put(D, i, j, weight);
        put(next, i, j, j);
      }
    });

    const pathBetween = (i: number, j: number): number[] | null => {
      if (i === j) return [i];
      const path = [i];
      for (let at_ = i; at_ !== j;) {
        const step = next[at_]?.[j];
        if (step === null || step === undefined || path.length > n) return null;
        path.push(step);
        at_ = step;
      }
      return path;
    };
    const describe = (i: number, j: number) => {
      const d = at(D, i, j);
      if (d === Infinity) return `No path from ${names[i]} to ${names[j]} so far.`;
      if (d === -Infinity)
        return `The distance from ${names[i]} to ${names[j]} is undefined because of a negative cycle.`;
      const path = pathBetween(i, j);
      return `${names[i]} to ${names[j]}: ${d}${path ? ` via ${path.map((p) => names[p]).join(" → ")}` : ""}`;
    };
    const matrix = (title: string, cell: (i: number, j: number) => TableCell): TableView => ({
      kind: "table",
      title,
      corner: "from \\ to",
      columns: names,
      rows: range.map((i) => ({ label: names[i] ?? "", cells: range.map((j) => cell(i, j)) })),
    });
    const views = (mark: (i: number, j: number) => Partial<TableCell> = () => ({})) => [
      {
        ...matrix("Distances D", (i, j) => ({
          value: formatDistance(at(D, i, j)),
          note: describe(i, j),
          ...mark(i, j),
        })),
        slot: "stage" as const,
      },
      matrix("Next vertex on the path", (i, j) => ({
        value: names[next[i]?.[j] ?? -1] ?? "–",
        ...mark(i, j),
      })),
    ];

    t.step({
      op: "Initialize",
      lines: [1, 2, 3],
      text: "The matrix starts with the direct edges. ∞ means no edge, which is not the same as an edge of weight 0.",
      counters,
      views: views(),
    });

    for (const k of range) {
      const via = t.ids[k] ?? "";
      t.paint(via, "compare");
      t.step({
        op: `Allow ${names[k]}`,
        lines: [4],
        text: `Paths may now also pass through ${names[k]}.`,
        vars: { k: names[k] ?? "" },
        counters: { ...counters },
        views: views((i, j) => (i === k || j === k ? { tone: "frontier" } : {})),
      });
      for (const i of range) {
        for (const j of range) {
          const left = at(D, i, k);
          const right = at(D, k, j);
          // Paths that start or end at k cannot improve by passing through k, unless a cycle at k is negative.
          if ((i === k || j === k) && at(D, k, k) >= 0) continue;
          if (left === Infinity || right === Infinity) continue;
          const old = at(D, i, j);
          const candidate = left + right;
          const improves = candidate < old;
          counters.comparisons++;
          if (improves) {
            counters.updates++;
            put(D, i, j, candidate);
            put(next, i, j, next[i]?.[k] ?? null);
          }
          const ends = [t.ids[i] ?? "", t.ids[j] ?? ""];
          for (const id of ends) if (id !== via) t.paint(id, "frontier");
          t.step({
            op: improves ? "Improve" : "Keep",
            lines: improves ? [5, 6, 7, 8] : [5, 6],
            text: improves
              ? `Going from ${names[i]} to ${names[j]} through ${names[k]} costs ${candidate}, which is better than ${formatDistance(old)}.`
              : `Going from ${names[i]} to ${names[j]} through ${names[k]} costs ${candidate}, which is no better than ${formatDistance(old)}.`,
            formula: `D[${names[i]}][${names[j]}] = min(${formatDistance(old)}, ${left} + ${right < 0 ? `(${right})` : right}) = ${Math.min(old, candidate)}`,
            vars: { k: names[k] ?? "", i: names[i] ?? "", j: names[j] ?? "" },
            counters: { ...counters },
            views: views((r, c) =>
              r === i && c === j
                ? { tone: improves ? "done" : "current" }
                : (r === i && c === k) || (r === k && c === j)
                  ? { tone: "compare" }
                  : {},
            ),
          });
          for (const id of ends) if (id !== via) t.paint(id, "idle");
        }
      }
      t.paint(via, "idle");
    }

    const onCycle = range.filter((k) => at(D, k, k) < 0);
    const reaches = D.map((row) => row.map((d) => d < Infinity));
    const undefinedPairs = new Set<string>();
    for (const k of onCycle) {
      for (const i of range) {
        for (const j of range) {
          if (reaches[i]?.[k] && reaches[k]?.[j]) {
            undefinedPairs.add(`${i},${j}`);
            put(D, i, j, -Infinity);
          }
        }
      }
    }
    for (const k of onCycle) t.paint(t.ids[k] ?? "", "bad");
    const hasCycle = onCycle.length > 0;
    t.step({
      op: "Finished",
      lines: [9],
      text: hasCycle
        ? `The diagonal is negative at ${onCycle.map((k) => names[k]).join(", ")}, which reveals a negative cycle. Every pair that can pass through it has no shortest distance.`
        : "No diagonal entry is negative, so there is no negative cycle and every distance is final. Select a cell to see its path.",
      result: hasCycle
        ? `Negative cycle: ${undefinedPairs.size} pairs are undefined`
        : "All-pairs shortest distances found",
      counters: { ...counters },
      views: views((i, j) => (undefinedPairs.has(`${i},${j}`) ? { tone: "bad" } : {})),
    });
    return {
      ids: t.ids,
      D,
      hasCycle,
      path: (i: number, j: number) =>
        at(D, i, j) === -Infinity ? null : (pathBetween(i, j)?.map((p) => t.ids[p] ?? "") ?? null),
    };
  },
});
