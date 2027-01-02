/** Manual runs on graphs. Vertex ids of sample graphs are their labels. */
import type { EdgeId, GraphInput, VertexId } from "@/types/graph";
import type { GraphView, SequenceView, TableView, Tone, View } from "@/types/view";
import { formatList } from "@/utils/format";
import { buildAdjacencyList, compareLabels, sortedVertices } from "@/utils/graph";
import type { Option } from "../question";
import { sampleGraph } from "../samples";
import { finished, type Exercise, type Position } from "./types";

const idsOf = ({ graph }: GraphInput) => sortedVertices(graph).map((v) => v.id);
const edgeName = (a: string, b: string) => [a, b].sort(compareLabels).join("–");

function graphView(
  input: GraphInput,
  tone: (id: VertexId) => Tone,
  note: (id: VertexId) => string | undefined = () => undefined,
  edges: ReadonlyMap<EdgeId, Tone> = new Map(),
): GraphView {
  return {
    kind: "graph",
    title: "Graph",
    slot: "stage",
    edges: Object.fromEntries(input.graph.edges.map((e) => [e.id, edges.get(e.id) ?? "idle"])),
    vertices: Object.fromEntries(
      idsOf(input).map((id) => {
        const text = note(id);
        return [id, text === undefined ? { tone: tone(id) } : { tone: tone(id), note: text }];
      }),
    ),
  };
}
const sequence = (title: string, items: readonly string[], hint?: string): SequenceView => ({
  kind: "sequence",
  title,
  ...(hint && { hint }),
  items: items.map((label, i) => ({ id: `${label}-${i}`, label })),
});

const equallyGood = (accepts: readonly string[], given: string, name = (x: string) => x) => {
  const others = accepts.filter((a) => a !== given).map(name);
  return others.length === 0 ? "" : ` ${formatList(others)} would have been equally valid.`;
};

// Traversals

function traversal(kind: "bfs" | "dfs", input: GraphInput): Position {
  const ids = idsOf(input);
  const neighbors = buildAdjacencyList(input.graph);
  const isBfs = kind === "bfs";
  const LEAVE = "leave";

  const at = (
    waiting: readonly VertexId[],
    order: readonly VertexId[],
    tree: ReadonlyMap<EdgeId, Tone>,
    left: number,
  ): Position => {
    const current = isBfs ? waiting[0] : waiting.at(-1);
    const seen = new Set(order);
    const views: View[] = [
      graphView(
        input,
        (id) =>
          id === current
            ? "current"
            : waiting.includes(id)
              ? "frontier"
              : seen.has(id)
                ? "done"
                : "idle",
        (id) => (seen.has(id) ? `#${order.indexOf(id) + 1}` : undefined),
        tree,
      ),
      sequence(isBfs ? "Queue" : "Call stack", waiting, isBfs ? "front → back" : "bottom → top"),
      sequence("Discovered, in order", order),
    ];
    const figure = { views, graph: input, showsSource: true };
    if (current === undefined) return finished(figure, `Order: ${order.join(" → ")}`);
    const open = (neighbors.get(current) ?? []).filter((n) => !seen.has(n.vertex));
    const accepts = open.length > 0 ? open.map((n) => n.vertex) : [LEAVE];
    const leave = isBfs ? `Finish ${current} and remove it` : `Return from ${current}`;
    return {
      ...figure,
      prompt: isBfs
        ? `${current} is at the front of the queue. What happens next?`
        : `The search is at ${current}. What happens next?`,
      options: [
        ...ids
          .filter((id) => !seen.has(id))
          .map((id) => ({
            value: id,
            label: isBfs ? `Discover ${id}` : `Visit ${id}`,
          })),
        { value: LEAVE, label: leave },
      ],
      accepts,
      explain: (x) =>
        x === LEAVE
          ? `Every neighbor of ${current} has been discovered, so ${current} is complete.`
          : `${x} is an undiscovered neighbor of ${current}, so it is ${isBfs ? "added to the queue" : "visited at once"}.${equallyGood(accepts, x)}`,
      reject: (x) =>
        x === LEAVE
          ? `${current} still has an undiscovered neighbor.`
          : `There is no edge between ${current} and ${x}. Only neighbors of the current vertex can be ${isBfs ? "discovered" : "visited"} now.`,
      hints: [
        isBfs
          ? "Breadth-first search discovers all neighbors of the front vertex before it moves on."
          : "Depth-first search goes to an undiscovered neighbor if there is one. Otherwise it returns.",
        `The neighbors of ${current} are ${formatList((neighbors.get(current) ?? []).map((n) => n.vertex))}.`,
        open.length > 0
          ? "At least one of them has not been discovered. Choose it."
          : "All of them have been discovered, so nothing is left to do here.",
      ],
      next: (x) => {
        if (x === LEAVE)
          return at(isBfs ? waiting.slice(1) : waiting.slice(0, -1), order, tree, left - 1);
        const edge = open.find((n) => n.vertex === x)?.edge;
        return at(
          [...waiting, x],
          [...order, x],
          edge ? new Map([...tree, [edge, "done"]]) : tree,
          left - 1,
        );
      },
      // Every vertex is discovered once and finished once. The start is discovered already.
      progress: 1 - left / (2 * ids.length - 1),
      result: null,
    };
  };
  const source = input.source ?? "";
  return at([source], [source], new Map(), 2 * ids.length - 1);
}

// Dijkstra

function shortestPaths(input: GraphInput): Position {
  const ids = idsOf(input);
  const neighbors = buildAdjacencyList(input.graph);
  interface State {
    readonly dist: ReadonlyMap<VertexId, number>;
    readonly final: ReadonlySet<VertexId>;
    readonly tree: ReadonlyMap<VertexId, EdgeId>;
  }
  const show = (d: number | undefined) => (d === undefined ? "∞" : String(d));
  const figure = ({ dist, final, tree }: State, current?: VertexId, active?: EdgeId) => {
    const edges = new Map<EdgeId, Tone>([...tree.values()].map((e) => [e, "done"]));
    if (active) edges.set(active, "compare");
    const table: TableView = {
      kind: "table",
      title: "Distances",
      corner: "Vertex",
      columns: ids,
      rows: [
        {
          label: "Distance",
          cells: ids.map((id) => ({
            value: show(dist.get(id)),
            ...(id === current && { tone: "current" as const }),
          })),
        },
        { label: "Final", cells: ids.map((id) => ({ value: final.has(id) ? "yes" : "no" })) },
      ],
    };
    return {
      graph: input,
      isWeighted: true,
      showsSource: true,
      views: [
        graphView(
          input,
          (id) =>
            id === current
              ? "current"
              : final.has(id)
                ? "done"
                : dist.has(id)
                  ? "frontier"
                  : "idle",
          (id) => (dist.has(id) ? show(dist.get(id)) : undefined),
          edges,
        ),
        table,
      ],
    };
  };

  const choose = (state: State): Position => {
    const { dist, final } = state;
    const open = ids.filter((id) => !final.has(id) && dist.has(id));
    if (open.length === 0)
      return finished(
        figure(state),
        `Distances: ${ids.map((id) => `${id} ${show(dist.get(id))}`).join(", ")}`,
      );
    const least = Math.min(...open.map((id) => dist.get(id) ?? Infinity));
    const accepts = open.filter((id) => dist.get(id) === least);
    return {
      ...figure(state),
      prompt: "Which vertex becomes final next?",
      options: ids.filter((id) => !final.has(id)).map((id) => ({ value: id, label: id })),
      accepts,
      explain: (x) =>
        `${x} has the smallest tentative distance, ${least}. With nonnegative weights no other path to it can be shorter.${equallyGood(accepts, x)}`,
      reject: (x) =>
        dist.has(x)
          ? `${x} has distance ${show(dist.get(x))}, but another open vertex is closer. A path through that one could still improve ${x}.`
          : `${x} has not been reached yet, so its distance is still infinite.`,
      hints: [
        "The open vertex that is closest to the start cannot be improved any more.",
        `Open vertices with a distance: ${open.map((id) => `${id} (${show(dist.get(id))})`).join(", ")}.`,
        `Choose ${accepts.length > 1 ? "one of the vertices" : "the vertex"} with distance ${least}.`,
      ],
      next: (x) =>
        relax(
          { ...state, final: new Set([...final, x]) },
          x,
          (neighbors.get(x) ?? []).filter((n) => !final.has(n.vertex) && n.vertex !== x),
        ),
      progress: final.size / ids.length,
      result: null,
    };
  };

  type Neighbors = readonly { vertex: VertexId; edge: EdgeId; weight: number }[];
  const relax = (state: State, u: VertexId, rest: Neighbors): Position => {
    const [edge, ...others] = rest;
    if (!edge) return choose(state);
    const { dist, final, tree } = state;
    const v = edge.vertex;
    const from = dist.get(u) ?? 0;
    const old = dist.get(v);
    const through = from + edge.weight;
    const better = old === undefined || through < old;
    const value = better ? through : old;
    return {
      ...figure(state, u, edge.edge),
      prompt: `${u} is final. The edge ${edgeName(u, v)} has weight ${edge.weight}. What is the distance of ${v} after relaxing it?`,
      options: null,
      accepts: [String(value)],
      explain: () =>
        better
          ? `${from} + ${edge.weight} = ${through} is less than ${show(old)}, so the distance of ${v} becomes ${through}.`
          : `${from} + ${edge.weight} = ${through} is not less than ${show(old)}, so ${v} keeps its distance.`,
      reject: (x) =>
        Number(x) === edge.weight
          ? `${x} is only the weight of the edge. The path also has to reach ${u} first.`
          : Number(x) === through
            ? `${x} is the length through ${u}, but ${v} already has a shorter distance.`
            : `Compare the current distance of ${v} with the path through ${u}.`,
      hints: [
        "Relaxing keeps the smaller of two values: the known distance and the distance through the new final vertex.",
        `${u} has distance ${from}, the edge weighs ${edge.weight}, and ${v} has distance ${show(old)}.`,
        `Compare ${from} + ${edge.weight} with ${show(old)}.`,
      ],
      next: () =>
        relax(
          better
            ? {
                final,
                dist: new Map([...dist, [v, through]]),
                tree: new Map([...tree, [v, edge.edge]]),
              }
            : state,
          u,
          others,
        ),
      progress: final.size / ids.length,
      result: null,
    };
  };
  return choose({ dist: new Map([[input.source ?? "", 0]]), final: new Set(), tree: new Map() });
}

// Spanning trees

function primRun(input: GraphInput): Position {
  const ids = idsOf(input);
  const { edges } = input.graph;
  const at = (inTree: readonly VertexId[], chosen: readonly EdgeId[]): Position => {
    const total = edges.filter((e) => chosen.includes(e.id)).reduce((s, e) => s + e.weight, 0);
    const crossing = edges.filter((e) => inTree.includes(e.source) !== inTree.includes(e.target));
    const tones = new Map<EdgeId, Tone>([
      ...crossing.map((e) => [e.id, "frontier"] as const),
      ...chosen.map((id) => [id, "done"] as const),
    ]);
    const figure = {
      graph: input,
      isWeighted: true,
      showsSource: true,
      views: [
        graphView(input, (id) => (inTree.includes(id) ? "done" : "idle"), undefined, tones),
        sequence("Vertices in the tree", inTree),
      ],
    };
    if (crossing.length === 0) return finished(figure, `Spanning tree with total weight ${total}`);
    const least = Math.min(...crossing.map((e) => e.weight));
    const accepts = crossing.filter((e) => e.weight === least).map((e) => e.id);
    const find = (id: string) => edges.find((e) => e.id === id);
    const name = (id: string) => {
      const e = find(id);
      return e ? edgeName(e.source, e.target) : id;
    };
    return {
      ...figure,
      prompt: "Which edge is added to the tree next?",
      options: edgeOptions(input, (id) => !chosen.includes(id)),
      accepts,
      explain: (x) =>
        `${name(x)} with weight ${least} is the cheapest edge that leaves the tree, so the cut property makes it safe.${equallyGood(accepts, x, name)}`,
      reject: (x) => {
        const e = find(x);
        if (!e) return "This edge does not exist.";
        if (crossing.includes(e))
          return `${name(x)} leaves the tree, but a cheaper edge does as well.`;
        return inTree.includes(e.source)
          ? `Both ends of ${name(x)} are in the tree. Adding it would close a cycle.`
          : `${name(x)} does not touch the tree yet.`;
      },
      hints: [
        "Prim's algorithm grows one tree. By the cut property, the cheapest edge leaving it is safe.",
        `The tree contains ${formatList(inTree)}. Edges that leave it: ${crossing.map((e) => `${name(e.id)} (${e.weight})`).join(", ")}.`,
        `Choose an edge of weight ${least} from that list.`,
      ],
      next: (x) => {
        const e = find(x);
        const added = e && (inTree.includes(e.source) ? e.target : e.source);
        return at(added ? [...inTree, added] : inTree, [...chosen, x]);
      },
      progress: chosen.length / (ids.length - 1),
      result: null,
    };
  };
  return at([input.source ?? ""], []);
}

const edgeOptions = (input: GraphInput, keep: (id: EdgeId) => boolean): Option[] =>
  input.graph.edges
    .filter((e) => keep(e.id))
    .map((e) => ({ value: e.id, label: `${edgeName(e.source, e.target)}: ${e.weight}` }))
    .sort((a, b) => compareLabels(a.label, b.label));

function kruskalRun(input: GraphInput): Position {
  const ids = idsOf(input);
  const { edges } = input.graph;
  const byId = (id: string) => edges.find((e) => e.id === id);
  const name = (id: string) => {
    const e = byId(id);
    return e ? edgeName(e.source, e.target) : id;
  };
  interface State {
    readonly chosen: readonly EdgeId[];
    readonly rejected: readonly EdgeId[];
  }
  /** The component of every vertex, named after its first vertex. */
  const components = (chosen: readonly EdgeId[]) => {
    const group = new Map(ids.map((id) => [id, id]));
    for (const id of chosen) {
      const e = byId(id);
      const [a, b] = [group.get(e?.source ?? ""), group.get(e?.target ?? "")];
      if (!a || !b) continue;
      const [keep, drop] = a < b ? [a, b] : [b, a];
      for (const [v, g] of group) if (g === drop) group.set(v, keep);
    }
    return group;
  };
  const figure = ({ chosen, rejected }: State, active?: EdgeId) => {
    const group = components(chosen);
    const tones = new Map<EdgeId, Tone>([
      ...chosen.map((id) => [id, "done"] as const),
      ...rejected.map((id) => [id, "off"] as const),
      ...(active ? [[active, "compare"] as const] : []),
    ]);
    const names = [...new Set(group.values())];
    return {
      graph: input,
      isWeighted: true,
      views: [
        graphView(
          input,
          (id) =>
            [...group.values()].filter((g) => g === group.get(id)).length > 1 ? "done" : "idle",
          undefined,
          tones,
        ),
        {
          kind: "buckets",
          title: "Components",
          buckets: names.map((g, i) => ({
            label: String(i + 1),
            items: ids.filter((id) => group.get(id) === g).map((label) => ({ label })),
          })),
        } satisfies View,
      ],
    };
  };
  const weigh = (chosen: readonly EdgeId[]) =>
    chosen.reduce((sum, id) => sum + (byId(id)?.weight ?? 0), 0);

  const choose = (state: State): Position => {
    const { chosen, rejected } = state;
    if (chosen.length === ids.length - 1)
      return finished(figure(state), `Spanning tree with total weight ${weigh(chosen)}`);
    const left = edges.filter((e) => !chosen.includes(e.id) && !rejected.includes(e.id));
    const least = Math.min(...left.map((e) => e.weight));
    const accepts = left.filter((e) => e.weight === least).map((e) => e.id);
    return {
      ...figure(state),
      prompt: "Which edge is considered next?",
      options: edgeOptions(input, (id) => left.some((e) => e.id === id)),
      accepts,
      explain: (x) =>
        `${name(x)} has the smallest remaining weight, ${least}.${equallyGood(accepts, x, name)}`,
      reject: (x) =>
        `${name(x)} weighs ${byId(x)?.weight ?? 0}. Kruskal's algorithm goes through the edges from cheapest to most expensive, and a cheaper one is left.`,
      hints: [
        "Kruskal's algorithm looks at the edges by weight, wherever they are in the graph.",
        `The smallest remaining weight is ${least}.`,
        `Choose ${accepts.length > 1 ? "any edge" : "the edge"} with weight ${least}.`,
      ],
      next: (x) => decide(state, x),
      progress: chosen.length / (ids.length - 1),
      result: null,
    };
  };
  const decide = (state: State, id: EdgeId): Position => {
    const e = byId(id);
    const group = components(state.chosen);
    const [a, b] = [e?.source ?? "", e?.target ?? ""];
    const isSame = group.get(a) === group.get(b);
    return {
      ...figure(state, id),
      prompt: `Does ${name(id)} belong in the spanning tree?`,
      options: [
        { value: "accept", label: `Accept ${name(id)}` },
        { value: "reject", label: `Reject ${name(id)}` },
      ],
      accepts: [isSame ? "reject" : "accept"],
      explain: () =>
        isSame
          ? `${a} and ${b} are already connected, so ${name(id)} would close a cycle.`
          : `${a} and ${b} are in different components, so ${name(id)} joins them without a cycle.`,
      reject: () =>
        isSame
          ? `${a} and ${b} are already connected by accepted edges.`
          : `${a} and ${b} are not connected yet, so this edge cannot close a cycle.`,
      hints: [
        "An edge is useful exactly when it connects two different components.",
        `${a} is in the component of ${group.get(a) ?? a}, and ${b} is in the component of ${group.get(b) ?? b}.`,
        "Accept the edge if these components are different. Otherwise reject it.",
      ],
      next: () =>
        choose(
          isSame
            ? { ...state, rejected: [...state.rejected, id] }
            : { ...state, chosen: [...state.chosen, id] },
        ),
      progress: state.chosen.length / (ids.length - 1),
      result: null,
    };
  };
  return choose({ chosen: [], rejected: [] });
}

function topologicalRun(input: GraphInput): Position {
  const ids = idsOf(input);
  const at = (order: readonly VertexId[]): Position => {
    const degree = (id: VertexId) =>
      input.graph.edges.filter((e) => e.target === id && !order.includes(e.source)).length;
    const figure = {
      graph: input,
      views: [
        graphView(
          input,
          (id) => (order.includes(id) ? "done" : "idle"),
          (id) => (order.includes(id) ? `#${order.indexOf(id) + 1}` : undefined),
          new Map(
            input.graph.edges
              .filter((e) => order.includes(e.source))
              .map((e) => [e.id, "off"] as const),
          ),
        ),
        sequence("Order so far", order),
      ],
    };
    if (order.length === ids.length) return finished(figure, `Order: ${order.join(" → ")}`);
    const open = ids.filter((id) => !order.includes(id));
    const accepts = open.filter((id) => degree(id) === 0);
    return {
      ...figure,
      prompt: "Which vertex can be placed next?",
      options: open.map((id) => ({ value: id, label: id })),
      accepts,
      explain: (x) =>
        `Nothing that is still open points to ${x}, so it can be placed.${equallyGood(accepts, x)}`,
      reject: (x) => {
        const before = input.graph.edges
          .filter((e) => e.target === x && !order.includes(e.source))
          .map((e) => e.source);
        return `${formatList(before)} must come before ${x}.`;
      },
      hints: [
        "A vertex can be placed when all of its prerequisites have been placed.",
        `Open vertices and their open prerequisites: ${open.map((id) => `${id} (${degree(id)})`).join(", ")}.`,
        "Choose a vertex with 0 open prerequisites.",
      ],
      next: (x) => at([...order, x]),
      progress: order.length / ids.length,
      result: null,
    };
  };
  return at([]);
}

const weighted = (seed: number) => sampleGraph(seed, { maxWeight: 9 });
export const GRAPH_EXERCISES: readonly Exercise[] = [
  {
    id: "bfs",
    task: "Traverse the graph in breadth-first order. Any order of neighbors is accepted.",
    start: (seed) => traversal("bfs", sampleGraph(seed, { vertices: 6, edges: 8 })),
  },
  {
    id: "dfs",
    task: "Traverse the graph in depth-first order. Any order of neighbors is accepted.",
    start: (seed) => traversal("dfs", sampleGraph(seed, { vertices: 6, edges: 8 })),
  },
  {
    id: "dijkstra",
    task: "Make the vertices final one after the other and update the distances yourself.",
    start: (seed) => shortestPaths(sampleGraph(seed, { vertices: 5, edges: 7, maxWeight: 9 })),
  },
  {
    id: "prim",
    task: "Grow a minimum spanning tree from the start vertex.",
    start: (seed) => primRun(weighted(seed)),
  },
  {
    id: "kruskal",
    task: "Go through the edges by weight and decide which ones belong in the spanning tree.",
    start: (seed) => kruskalRun(weighted(seed)),
  },
  {
    id: "topological-sort",
    task: "Put the vertices in an order in which every edge points forward. Any valid order is accepted.",
    start: (seed) =>
      topologicalRun(sampleGraph(seed, { vertices: 6, edges: 8, directed: true, acyclic: true })),
  },
];
