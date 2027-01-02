/**
 * Why algorithms are correct. Each explanation comes with a check that evaluates its
 * invariant on the current step, by other means than the algorithm itself uses.
 */
import { type AlgorithmId } from "@/algorithms/catalog";
import { bellmanFord } from "@/algorithms/graph";
import { parseIntervals, type Interval } from "@/algorithms/shared/intervals";
import { silentRecorder } from "@/engine/recorder";
import type { GraphInput } from "@/types/graph";
import type { Operation, Row, Values } from "@/types/input";
import type { Step } from "@/types/step";
import type { View, ViewKind } from "@/types/view";
import { formatList } from "@/utils/format";
import { labelsOf } from "@/utils/graph";
import { UnionFind } from "@/utils/union-find";

export interface LiveCheck {
  readonly text: string;
  readonly holds: boolean;
}
export const PHASES = ["initialization", "maintenance", "termination"] as const;
export type Phase = (typeof PHASES)[number];

export interface Correctness {
  readonly id: AlgorithmId;
  readonly claim: string;
  /** Name of the argument, e.g. "Loop invariant" or "Exchange argument". */
  readonly method: string;
  readonly invariant: string;
  readonly phases: Readonly<Record<Phase, string>>;
  /** What would break the proof. */
  readonly needs: string;
  readonly check: (step: Step, values: Values) => LiveCheck | null;
}

const viewOf = <K extends ViewKind>(step: Step, kind: K, title?: string) =>
  step.views.find(
    (v): v is Extract<View, { kind: K }> => v.kind === kind && (!title || v.title === title),
  );
const arrayOf = (step: Step) =>
  (viewOf(step, "array")?.cells ?? []).map((c) => Number(c?.value ?? NaN));
const isSorted = (values: readonly number[]) =>
  values.every((v, i) => i === 0 || (values[i - 1] ?? 0) <= v);
const graphOf = (values: Values) => values.graph as GraphInput;

/** Cheapest spanning forest that contains the given edges, and whether they form a cycle. */
function spanningWeight({ graph }: GraphInput, forced: readonly string[]) {
  const sets = new UnionFind(graph.vertices.map((v) => v.id));
  let total = 0;
  let hasCycle = false;
  const must = graph.edges.filter((e) => forced.includes(e.id));
  const rest = graph.edges
    .filter((e) => !forced.includes(e.id))
    .sort((a, b) => a.weight - b.weight);
  for (const e of must) {
    if (!sets.union(e.source, e.target)) hasCycle = true;
    total += e.weight;
  }
  for (const e of rest) if (sets.union(e.source, e.target)) total += e.weight;
  return { total, hasCycle };
}
const safeEdges = (step: Step, values: Values): LiveCheck => {
  const input = graphOf(values);
  const edges = viewOf(step, "graph")?.edges ?? {};
  const chosen = Object.keys(edges).filter((id) => edges[id] === "done");
  const names = labelsOf(input.graph);
  const shown = input.graph.edges
    .filter((e) => chosen.includes(e.id))
    .map((e) => `${names.get(e.source)}–${names.get(e.target)}`);
  const withChosen = spanningWeight(input, chosen);
  const best = spanningWeight(input, []).total;
  return {
    text:
      shown.length === 0
        ? "No edge has been chosen yet, and every minimum spanning tree contains the empty set."
        : `${formatList(shown)} can be completed to a spanning tree of weight ${withChosen.total}. The minimum is ${best}.`,
    holds: !withChosen.hasCycle && withChosen.total === best,
  };
};

/** Best total weight of compatible intervals, by trying all selections. */
function bestSelection(list: readonly Interval[], weight: (i: Interval) => number): number {
  const [first, ...rest] = list;
  if (!first) return 0;
  const compatible = rest.filter((i) => i.start >= first.end || i.end <= first.start);
  return Math.max(bestSelection(rest, weight), weight(first) + bestSelection(compatible, weight));
}
/** The earliest time at which `count` compatible intervals can be over. */
function earliestEnd(list: readonly Interval[], count: number, from = -Infinity): number {
  if (count === 0) return from;
  return Math.min(
    Infinity,
    ...list.filter((i) => i.start >= from).map((i) => earliestEnd(list, count - 1, i.end)),
  );
}

export const CORRECTNESS: readonly Correctness[] = [
  {
    id: "bfs",
    claim:
      "Breadth-first search discovers every reachable vertex at its smallest number of edges from the start.",
    method: "Loop invariant",
    invariant:
      "The distances in the queue never decrease from front to back, and they differ by at most 1.",
    phases: {
      initialization: "At first the queue holds only the start, at distance 0.",
      maintenance:
        "The front vertex u has the smallest distance d. Its new neighbors get d + 1 and go to the back. Nothing in the queue is above d + 1, so the order is kept.",
      termination:
        "Vertices leave the queue by distance. If a shorter path to some v existed, the vertex before v on that path would have left the queue earlier and would have discovered v with the smaller distance.",
    },
    needs: "Every edge has to count the same. With weights, a path with more edges can be shorter.",
    check: (step) => {
      const graph = viewOf(step, "graph");
      const queue = viewOf(step, "sequence", "Queue");
      if (!graph || !queue) return null;
      const byLabel = (label: string) => Number(graph.vertices[label]?.note?.slice(2));
      // Item ids are the vertex id, a dash and the position.
      const distances = queue.items.map((i) => byLabel(i.id.slice(0, i.id.lastIndexOf("-"))));
      return {
        text:
          distances.length === 0
            ? "The queue is empty, so there is nothing to compare."
            : `The distances in the queue are ${distances.join(", ")}.`,
        holds: isSorted(distances) && (distances.at(-1) ?? 0) - (distances[0] ?? 0) <= 1,
      };
    },
  },
  {
    id: "dijkstra",
    claim:
      "When Dijkstra's algorithm makes a vertex final, its distance is the length of a shortest path.",
    method: "Loop invariant",
    invariant: "Every final vertex has its true shortest distance.",
    phases: {
      initialization:
        "No vertex is final at first. The start is the first one, and its distance 0 is right.",
      maintenance:
        "Let u be the closest open vertex. Any other path to u has to leave the final vertices somewhere, over an open vertex x. Reaching x already costs at least as much as u, and the rest of the path cannot make it cheaper. So the distance of u is right.",
      termination: "Every reachable vertex becomes final, so all distances are right.",
    },
    needs: "No weight may be negative. Otherwise the rest of a path could make it cheaper.",
    check: (step, values) => {
      const table = viewOf(step, "table");
      const input = graphOf(values);
      if (!table) return null;
      const { dist } = bellmanFord.run({ graph: input }, silentRecorder);
      const names = labelsOf(input.graph);
      const truth = new Map([...dist].map(([id, d]) => [names.get(id) ?? id, d]));
      const final = table.columns.flatMap((name, c) =>
        /final/i.test(table.rows[2]?.cells[c]?.value ?? "")
          ? [{ name, given: Number(table.rows[0]?.cells[c]?.value) }]
          : [],
      );
      return {
        text:
          final.length === 0
            ? "No vertex is final yet."
            : `Final distances: ${final.map((f) => `${f.name} ${f.given}`).join(", ")}. Bellman-Ford computes the same values.`,
        holds: final.every((f) => truth.get(f.name) === f.given),
      };
    },
  },
  {
    id: "kruskal",
    claim: "Kruskal's algorithm finds a spanning tree with the smallest total weight.",
    method: "Exchange argument",
    invariant: "The accepted edges are part of some minimum spanning tree.",
    phases: {
      initialization:
        "Before the first edge, nothing is accepted. Every minimum spanning tree contains the empty set.",
      maintenance:
        "Suppose the next accepted edge e is not in the minimum tree T. Adding e to T closes a cycle, and that cycle contains another edge f between the two components that e joins. f has not been considered yet, so it is at least as expensive as e. Replacing f by e keeps the tree minimal.",
      termination:
        "An edge is only rejected when it closes a cycle. At the end everything is connected, so the accepted edges are the whole tree.",
    },
    needs:
      "The graph must be undirected. If it is not connected, the same argument works for each component.",
    check: safeEdges,
  },
  {
    id: "prim",
    claim: "Prim's algorithm finds a spanning tree with the smallest total weight.",
    method: "Cut property",
    invariant: "The edges of the growing tree are part of some minimum spanning tree.",
    phases: {
      initialization: "At first the tree is a single vertex without edges.",
      maintenance:
        "The tree splits the vertices into inside and outside. Let e be the cheapest edge across this cut. A minimum tree without e has to cross the cut somewhere else, over an edge f that is at least as expensive. Exchanging f for e keeps it minimal, so adding e is safe.",
      termination:
        "When no edge leaves the tree, all vertices are inside, and the tree is minimal.",
    },
    needs:
      "The graph must be undirected. If it is not connected, the algorithm builds one tree per component.",
    check: safeEdges,
  },
  {
    id: "binary-search",
    claim: "If the target is in the array, binary search finds it. If not, it says so.",
    method: "Loop invariant",
    invariant: "If the target is in the array, it is between left and right.",
    phases: {
      initialization: "At first the range is the whole array.",
      maintenance:
        "If the middle value is too small, everything left of it is too small as well, because the array is sorted. Dropping that half cannot drop the target. The other case is symmetric.",
      termination:
        "The range shrinks in every round, so the loop ends. Either the target was found, or the range is empty. Then the invariant says that the target is not in the array.",
    },
    needs: "The array must be sorted. Otherwise a dropped half can contain the target.",
    check: (step, values) => {
      const list = values.values as readonly number[];
      const target = values.target as number;
      const at = list.flatMap((v, i) => (v === target ? [i] : []));
      const [left, right] = [Number(step.vars?.left), Number(step.vars?.right)];
      if (step.result)
        return {
          text: `The answer is “${step.result}”, and the array ${at.length > 0 ? `holds ${target} at index ${at.join(", ")}` : `does not contain ${target}`}.`,
          holds: step.result.startsWith("Found") === at.length > 0,
        };
      if (Number.isNaN(left))
        return {
          text: `The range is empty, and the array ${at.length > 0 ? "contains" : "does not contain"} ${target}.`,
          holds: at.length === 0,
        };
      return {
        text:
          at.length === 0
            ? `${target} is not in the array, so the statement is true for every range.`
            : `The range is ${left} to ${right}, and ${target} is at index ${at.join(", ")}.`,
        holds: at.length === 0 || at.some((i) => i >= left && i <= right),
      };
    },
  },
  {
    id: "insertion-sort",
    claim: "Insertion sort returns the same values in ascending order.",
    method: "Loop invariant",
    invariant:
      "Before round i, the first i positions hold the first i original values in ascending order.",
    phases: {
      initialization: "Before round 1, the prefix has one value. A single value is sorted.",
      maintenance:
        "Round i moves all larger values one position to the right and puts the key into the gap. Everything left of it is not larger and everything right of it is larger, so the first i + 1 positions are sorted.",
      termination: "After the last round the prefix is the whole array.",
    },
    needs: "Any two values must be comparable. Nothing else is required.",
    check: (step) => {
      const list = arrayOf(step);
      if (step.result)
        return { text: `All ${list.length} values are in order.`, holds: isSorted(list) };
      const i = Number(step.vars?.i);
      if (Number.isNaN(i)) return null;
      const prefix = list.slice(0, step.op === "Insert" ? i + 1 : i);
      return {
        text: `The sorted part is ${prefix.join(", ")}.${step.op === "Insert" || step.op === "Take key" ? "" : ` The key ${step.vars?.key} is held separately.`}`,
        holds: isSorted(prefix),
      };
    },
  },
  {
    id: "interval-scheduling",
    claim: "Choosing the earliest end gives the largest possible number of compatible intervals.",
    method: "Greedy stays ahead",
    invariant:
      "After k selections, the last selected interval ends no later than the k-th interval of any other valid plan.",
    phases: {
      initialization: "Before the first selection there is nothing to compare.",
      maintenance:
        "Take any other plan. By the invariant, its k-th interval ends no earlier than ours, so its next interval is also available to us. We choose the available one that ends first, so we end no later again.",
      termination:
        "If another plan had one interval more, that interval would still be available to us. But the algorithm only stops when none is left.",
    },
    needs: "All intervals must be worth the same. With weights, fewer intervals can be better.",
    check: (step, values) => {
      const list = parseIntervals(values.intervals as readonly Row[]);
      const k = Number(step.counters?.selected ?? 0);
      if (k === 0) return { text: "Nothing has been selected yet.", holds: true };
      const last = Number(step.vars?.last);
      const best = earliestEnd(list, k);
      if (Number.isNaN(last))
        return {
          text: `${k} intervals were selected. Trying all selections gives ${bestSelection(list, () => 1)} at most.`,
          holds: k === bestSelection(list, () => 1),
        };
      return {
        text: `${k} selected, and the last one ends at ${last}. No plan can finish ${k} ${k === 1 ? "interval" : "intervals"} before ${best}.`,
        holds: last <= best,
      };
    },
  },
  {
    id: "knapsack",
    claim: "The last cell holds the largest value that fits into the capacity.",
    method: "Induction over the table",
    invariant:
      "DP[i][w] is the largest value that the first i items can have with a weight of at most w.",
    phases: {
      initialization: "Without items the value is 0 for every capacity, which is what row 0 says.",
      maintenance:
        "An optimal selection either leaves item i or contains it. If it leaves it, its value is DP[i−1][w]. If it contains it, the other items are an optimal selection for the remaining capacity, because a better one could be exchanged into it. The recurrence takes the larger of both.",
      termination: "The last cell covers all items and the whole capacity.",
    },
    needs: "Weights must be whole numbers, so that every remaining capacity has a column.",
    check: (step, values) => {
      const items = values.items as readonly Row[];
      const [i, w] = [Number(step.vars?.i), Number(step.vars?.w)];
      if (Number.isNaN(i)) return { text: "All filled cells follow the same rule.", holds: true };
      const value = Number(viewOf(step, "table")?.rows[i]?.cells[w]?.value);
      let best = 0;
      for (let set = 0; set < 2 ** i; set++) {
        const chosen = items.slice(0, i).filter((_, k) => (set >> k) & 1);
        const weight = chosen.reduce((s, x) => s + (x.weight ?? 0), 0);
        if (weight <= w)
          best = Math.max(
            best,
            chosen.reduce((s, x) => s + (x.value ?? 0), 0),
          );
      }
      return {
        text: `DP[${i}][${w}] is ${value}. Trying all ${2 ** i} selections of the first ${i} ${i === 1 ? "item" : "items"} gives ${best}.`,
        holds: value === best,
      };
    },
  },
  {
    id: "weighted-interval-scheduling",
    claim: "The last entry of the table is the largest total weight of compatible intervals.",
    method: "Induction over the table",
    invariant:
      "OPT(j) is the largest total weight that the first j intervals allow, sorted by their end.",
    phases: {
      initialization: "Without intervals the weight is 0, so OPT(0) = 0.",
      maintenance:
        "An optimal plan for the first j intervals either leaves interval j, which gives OPT(j−1), or contains it. In that case all others end before it starts. These are the first p(j) intervals, and the best plan for them is OPT(p(j)).",
      termination:
        "The last entry covers all intervals. Walking back through the choices recovers the plan.",
    },
    needs:
      "The intervals must be sorted by their end. Otherwise the compatible ones would not come first.",
    check: (step, values) => {
      const j = Number(step.vars?.j);
      if (Number.isNaN(j)) return { text: "All filled entries follow the same rule.", holds: true };
      const sorted = parseIntervals(values.intervals as readonly Row[])
        .sort((a, b) => a.end - b.end || a.start - b.start)
        .slice(0, j);
      const value = Math.max(Number(step.vars?.take), Number(step.vars?.skip));
      const best = bestSelection(sorted, (i) => i.weight);
      return {
        text: `OPT(${j}) is ${value}. Trying all selections of the first ${j} ${j === 1 ? "interval" : "intervals"} gives ${best}.`,
        holds: value === best,
      };
    },
  },
  {
    id: "union-find",
    claim: "Two elements have the same representative exactly when unions have connected them.",
    method: "Invariant of the data structure",
    invariant:
      "Every tree contains exactly the elements of one set, and its root represents the set.",
    phases: {
      initialization: "Each new element is a tree of its own. It is connected with nothing else.",
      maintenance:
        "Union hangs the root of one tree below the root of the other. All elements of both trees now share one root, and no other tree changes. Path compression only shortens paths and keeps every root.",
      termination:
        "Find follows the parents to the root, so it returns the same answer for the whole set.",
    },
    needs: "Only roots may be attached. Linking an inner element would leave its old tree behind.",
    check: (step, values) => {
      const table = viewOf(step, "table");
      const log = values.log as readonly Operation[];
      const row = table?.rows.find((r) => r.label === "Representative");
      if (!table || !row) return null;
      const partition = (operations: readonly Operation[]) => {
        const sets = new UnionFind(table.columns);
        for (const { op, args } of operations)
          if (op === "union") sets.union(String(args[0]), String(args[1]));
        return groups(table.columns, (x) => sets.find(x));
      };
      const now = groups(table.columns, (x) => row.cells[table.columns.indexOf(x)]?.value ?? "");
      // While the last union is running, its two sets may still be apart.
      const holds = [log, log.slice(0, -1)].some((l) => partition(l) === now);
      return {
        text: `The trees contain ${now}. The unions so far connect the same elements.`,
        holds,
      };
    },
  },
];

function groups(items: readonly string[], keyOf: (item: string) => string): string {
  const sets = new Map<string, string[]>();
  for (const x of items) sets.set(keyOf(x), [...(sets.get(keyOf(x)) ?? []), x]);
  return [...sets.values()].map((set) => `{${set.join(", ")}}`).join(" ");
}

export const phaseOf = (index: number, length: number): Phase =>
  index === 0 ? "initialization" : index === length - 1 ? "termination" : "maintenance";
