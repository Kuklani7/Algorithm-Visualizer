import { bellmanFord, connectedComponents, dijkstra, kruskal } from "@/algorithms/graph";
import { silentRecorder } from "@/engine/recorder";
import type { GraphInput, VertexId } from "@/types/graph";
import {
  buildAdjacencyList,
  compareLabels,
  createEdge,
  findEdge,
  sortedVertices,
} from "@/utils/graph";
import { formatList } from "@/utils/format";
import { createRandom, randomInt, shuffle } from "@/utils/random";
import { UnionFind } from "@/utils/union-find";
import { readList, type Figure } from "../question";
import { sampleGraph } from "../samples";
import { numeric, right, wrong, type Challenge, type Check } from "./types";

const idsOf = ({ graph }: GraphInput) => sortedVertices(graph).map((v) => v.id);
export const figure = (graph: GraphInput, patch: Partial<Figure> = {}): Figure => ({
  graph,
  views: [
    {
      kind: "graph",
      title: "Graph",
      slot: "stage",
      vertices: Object.fromEntries(graph.graph.vertices.map((v) => [v.id, { tone: "idle" }])),
      edges: Object.fromEntries(graph.graph.edges.map((e) => [e.id, "idle"])),
    },
  ],
  ...patch,
});
const edgeName = (a: string, b: string) => [a, b].sort(compareLabels).join("–");

/** Reads vertex names in any case. Every vertex has to be there once. */
function readOrder(answer: string, ids: readonly VertexId[]): readonly VertexId[] | Check {
  const order = readList(answer.toUpperCase());
  const unknown = order.find((x) => !ids.includes(x));
  if (unknown) return wrong(`${unknown} is not a vertex of this graph.`);
  const missing = ids.filter((x) => !order.includes(x));
  if (missing.length > 0)
    return wrong(`${formatList(missing)} ${missing.length === 1 ? "is" : "are"} missing.`);
  if (new Set(order).size !== order.length) return wrong("A vertex appears twice.");
  return order;
}
const isCheck = (x: readonly VertexId[] | Check): x is Check => "isCorrect" in x;

/** Simulates a traversal that may visit neighbors in any order. */
export function traversalProblem(
  kind: "bfs" | "dfs",
  input: GraphInput,
  order: readonly VertexId[],
): string | null {
  const neighbors = buildAdjacencyList(input.graph);
  if (order[0] !== input.source) return `The traversal starts at ${input.source}.`;
  const seen = new Set<VertexId>([order[0] ?? ""]);
  const waiting: VertexId[] = [order[0] ?? ""];
  for (const v of order.slice(1)) {
    // Vertices without undiscovered neighbors are done and leave the queue or stack.
    for (;;) {
      const u = kind === "bfs" ? waiting[0] : waiting.at(-1);
      if (u === undefined) return `${v} cannot be reached.`;
      const open = (neighbors.get(u) ?? []).filter((n) => !seen.has(n.vertex));
      if (open.some((n) => n.vertex === v)) break;
      if (open.length > 0)
        return kind === "bfs"
          ? `${v} comes too early. ${u} still has an undiscovered neighbor.`
          : `${v} comes too early. The search is at ${u}, which still has an undiscovered neighbor.`;
      if (kind === "bfs") waiting.shift();
      else waiting.pop();
    }
    seen.add(v);
    waiting.push(v);
  }
  return null;
}
export function referenceOrder(kind: "bfs" | "dfs", input: GraphInput): string {
  const order: VertexId[] = [];
  const neighbors = buildAdjacencyList(input.graph);
  const visit = (u: VertexId) => {
    order.push(u);
    for (const { vertex } of neighbors.get(u) ?? []) if (!order.includes(vertex)) visit(vertex);
  };
  if (kind === "dfs") visit(input.source ?? "");
  else {
    order.push(input.source ?? "");
    for (const u of order)
      for (const { vertex } of neighbors.get(u) ?? [])
        if (!order.includes(vertex)) order.push(vertex);
  }
  return order.join(", ");
}

const traversalChallenge = (kind: "bfs" | "dfs"): Challenge["create"] => {
  const isBfs = kind === "bfs";
  return (seed) => {
    const input = sampleGraph(seed, { vertices: 7, edges: 9 });
    return {
      ...figure(input, { showsSource: true }),
      statement: `Write down an order in which ${isBfs ? "breadth-first" : "depth-first"} search can discover the vertices, starting at ${input.source}. Neighbors may be visited in any order.`,
      kind: "text",
      format: "Vertices separated by commas, for example A, B, C",
      check: (answer) => {
        const order = readOrder(answer, idsOf(input));
        if (isCheck(order)) return order;
        const problem = traversalProblem(kind, input, order);
        return problem ? wrong(problem) : right("This is a valid order.");
      },
      hints: [
        isBfs
          ? "Breadth-first search finishes all neighbors of one vertex before it continues with the next one in the queue."
          : "Depth-first search continues from the vertex it discovered last. It only goes back when that one has no undiscovered neighbor.",
        `The neighbors of ${input.source} are ${formatList((buildAdjacencyList(input.graph).get(input.source ?? "") ?? []).map((n) => n.vertex))}.`,
        isBfs
          ? "Write down all neighbors of the start, then the new neighbors of the first of them, and so on."
          : "Go to one neighbor of the start and keep going deeper from there.",
      ],
      explanation: isBfs
        ? "The queue makes the vertices come out in the order in which they were discovered. That is why distances never decrease along the order."
        : "The call stack remembers the way back. Several orders are possible, because the order of the neighbors is not part of the algorithm.",
      solution: referenceOrder(kind, input),
    };
  };
};

const weighted = (seed: number, vertices = 6) =>
  sampleGraph(seed, { vertices, edges: Math.round(vertices * 1.6), maxWeight: 9 });

export const GRAPH_CHALLENGES: readonly Challenge[] = [
  {
    id: "bfs-order",
    title: "Level by level",
    category: "Traversal",
    difficulty: "Beginner",
    objective: "Carry out a breadth-first search by hand.",
    related: ["bfs"],
    create: traversalChallenge("bfs"),
  },
  {
    id: "bfs-distance",
    title: "How many edges away?",
    category: "Traversal",
    difficulty: "Beginner",
    objective: "Find the smallest number of edges between two vertices.",
    related: ["bfs", "bidirectional-bfs"],
    create: (seed) => {
      const input = sampleGraph(seed, { vertices: 8, edges: 9 });
      const neighbors = buildAdjacencyList(input.graph);
      const dist = new Map([[input.source ?? "", 0]]);
      for (const [u, d] of dist)
        for (const { vertex } of neighbors.get(u) ?? [])
          if (!dist.has(vertex)) dist.set(vertex, d + 1);
      const target = [...dist].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
      return {
        ...figure({ ...input, target }, { showsSource: true, showsTarget: true }),
        statement: `How many edges does a shortest path from ${input.source} to ${target} have?`,
        ...numeric(dist.get(target) ?? 0),
        hints: [
          "Without weights, breadth-first search reaches every vertex on a path with as few edges as possible.",
          `These vertices are one edge away from ${input.source}: ${[...dist]
            .filter(([, d]) => d === 1)
            .map(([v]) => v)
            .join(", ")}.`,
          `Mark the vertices two edges away next, and continue until you reach ${target}.`,
        ],
        explanation: `The distances are ${[...dist].map(([v, d]) => `${v} ${d}`).join(", ")}.`,
      };
    },
  },
  {
    id: "dfs-order",
    title: "As deep as possible",
    category: "Traversal",
    difficulty: "Intermediate",
    objective: "Carry out a depth-first search by hand.",
    related: ["dfs"],
    create: traversalChallenge("dfs"),
  },
  {
    id: "topological-order",
    title: "Prerequisites first",
    category: "Traversal",
    difficulty: "Intermediate",
    objective: "Order the vertices of a graph without cycles so that every edge points forward.",
    related: ["topological-sort"],
    create: (seed) => {
      const input = sampleGraph(seed, { vertices: 7, edges: 9, directed: true, acyclic: true });
      const starts = idsOf(input).filter((v) => !input.graph.edges.some((e) => e.target === v));
      return {
        ...figure(input),
        statement:
          "Write down an order of all vertices in which every edge points from an earlier vertex to a later one.",
        kind: "text",
        format: "Vertices separated by commas, for example A, B, C",
        check: (answer) => {
          const order = readOrder(answer, idsOf(input));
          if (isCheck(order)) return order;
          const broken = input.graph.edges.find(
            (e) => order.indexOf(e.source) > order.indexOf(e.target),
          );
          return broken
            ? wrong(`${broken.source} has to come before ${broken.target}.`)
            : right("Every edge points forward.");
        },
        hints: [
          "A vertex can be placed as soon as everything that points to it has been placed.",
          `Nothing points to ${formatList(starts)}.`,
          "Place one of these vertices, remove its edges, and look for the next vertex without incoming edges.",
        ],
        explanation:
          "Removing vertices without incoming edges one after the other always works in a graph without cycles. There are usually several valid orders.",
        // Edges of an acyclic sample always lead to a later letter.
        solution: idsOf(input).join(", "),
      };
    },
  },
  {
    id: "count-components",
    title: "Separate worlds",
    category: "Traversal",
    difficulty: "Beginner",
    objective: "Count the connected components of a graph.",
    related: ["connected-components", "union-find"],
    create: (seed) => {
      const random = createRandom(seed);
      const base = sampleGraph(seed, { vertices: 9, edges: 9 });
      const edges = base.graph.edges.filter(() => random() < 0.55);
      const input = { ...base, graph: { ...base.graph, edges } };
      const { count } = connectedComponents.run({ graph: input }, silentRecorder);
      const lonely = idsOf(input).filter(
        (v) => !edges.some((e) => e.source === v || e.target === v),
      );
      return {
        ...figure(input),
        statement: "How many connected components does this graph have?",
        ...numeric(count),
        hints: [
          "Two vertices are in the same component when a path connects them. A vertex without edges is a component of its own.",
          lonely.length > 0
            ? `${formatList(lonely)} ${lonely.length === 1 ? "has" : "have"} no edges.`
            : "Every vertex has at least one edge.",
          "Start at A, mark everything you can reach, and count one. Repeat with a vertex that is not marked.",
        ],
        explanation: `A traversal from each unmarked vertex finds ${count} ${count === 1 ? "component" : "components"}.`,
      };
    },
  },
  {
    id: "dijkstra-distance",
    title: "The cheapest way",
    category: "Shortest paths",
    difficulty: "Beginner",
    objective: "Compute a shortest distance in a weighted graph.",
    related: ["dijkstra"],
    create: (seed) => {
      const input = weighted(seed);
      const { dist, path } = dijkstra.run({ graph: input }, silentRecorder);
      const target = input.target ?? "";
      return {
        ...figure(input, { isWeighted: true, showsSource: true, showsTarget: true }),
        statement: `What is the smallest total weight of a path from ${input.source} to ${target}?`,
        ...numeric(dist.get(target) ?? 0),
        hints: [
          "The path with the fewest edges is not always the cheapest one.",
          `The edges that lead to ${target} come from ${formatList((buildAdjacencyList(input.graph).get(target) ?? []).map((n) => n.vertex))}.`,
          `Find the distances of these vertices first, then add the last edge.`,
        ],
        explanation: `The path ${path?.join(" → ") ?? ""} has total weight ${dist.get(target) ?? 0}, and no other path is cheaper.`,
      };
    },
  },
  {
    id: "shortest-path",
    title: "Name the route",
    category: "Shortest paths",
    difficulty: "Intermediate",
    objective: "Give a shortest path, not only its length.",
    related: ["dijkstra", "bellman-ford"],
    create: (seed) => {
      const input = weighted(seed, 7);
      const { dist, path } = dijkstra.run({ graph: input }, silentRecorder);
      const [source, target] = [input.source ?? "", input.target ?? ""];
      const best = dist.get(target) ?? 0;
      return {
        ...figure(input, { isWeighted: true, showsSource: true, showsTarget: true }),
        statement: `Write down a path from ${source} to ${target} with the smallest total weight.`,
        kind: "text",
        format: "Vertices in order, for example A, C, F",
        check: (answer) => {
          const route = readList(answer.toUpperCase());
          if (route[0] !== source || route.at(-1) !== target)
            return wrong(`The path has to start at ${source} and end at ${target}.`);
          let total = 0;
          for (let i = 1; i < route.length; i++) {
            const [a, b] = [route[i - 1] ?? "", route[i] ?? ""];
            const edge = findEdge(input.graph, a, b);
            if (!edge) return wrong(`There is no edge between ${a} and ${b}.`);
            total += edge.weight;
          }
          return total === best
            ? right(`The total weight ${total} is as small as possible.`)
            : wrong(`This path weighs ${total}. A cheaper one exists.`);
        },
        hints: [
          "Every part of a shortest path is a shortest path itself.",
          `The smallest possible total weight is ${best}.`,
          `Work backward from ${target}: the vertex before it satisfies distance + edge weight = ${best}.`,
        ],
        explanation:
          "Dijkstra's algorithm stores for every vertex where its best distance came from. Following these links backward gives the path.",
        solution: path?.join(", ") ?? "",
      };
    },
  },
  {
    id: "dijkstra-order",
    title: "Final, one by one",
    category: "Shortest paths",
    difficulty: "Advanced",
    objective: "Predict the order in which Dijkstra's algorithm makes vertices final.",
    related: ["dijkstra"],
    create: (seed) => {
      const input = weighted(seed);
      const { dist } = dijkstra.run({ graph: input }, silentRecorder);
      const ids = idsOf(input);
      const at = (v: VertexId) => dist.get(v) ?? Infinity;
      return {
        ...figure(input, { isWeighted: true, showsSource: true }),
        statement: `In which order does Dijkstra's algorithm make the vertices final, starting at ${input.source}? Vertices at the same distance may be in any order.`,
        kind: "text",
        format: "Vertices separated by commas, for example A, B, C",
        check: (answer) => {
          const order = readOrder(answer, ids);
          if (isCheck(order)) return order;
          const i = order.findIndex((v, k) => k > 0 && at(v) < at(order[k - 1] ?? ""));
          return i === -1
            ? right("The distances never decrease along this order.")
            : wrong(
                `${order[i]} is closer to ${input.source} than ${order[i - 1]}, so it is final earlier.`,
              );
        },
        hints: [
          "Vertices become final in the order of their shortest distances.",
          `The edges at ${input.source} give the first tentative distances: ${(buildAdjacencyList(input.graph).get(input.source ?? "") ?? []).map((n) => `${n.vertex} ${n.weight}`).join(", ")}.`,
          "Compute all shortest distances and sort the vertices by them.",
        ],
        explanation: `The distances are ${ids.map((v) => `${v} ${at(v)}`).join(", ")}. Because no weight is negative, a vertex that is final later is never closer.`,
        solution: [...ids].sort((a, b) => at(a) - at(b)).join(", "),
      };
    },
  },
  {
    id: "negative-edge",
    title: "A detour that pays",
    category: "Shortest paths",
    difficulty: "Intermediate",
    objective: "Compute shortest distances when an edge has a negative weight.",
    related: ["bellman-ford", "dijkstra"],
    create: (seed) => {
      const random = createRandom(seed);
      const base = sampleGraph(seed, {
        vertices: 6,
        edges: 9,
        maxWeight: 9,
        directed: true,
        acyclic: true,
      });
      // Without cycles, a negative edge cannot create a negative cycle.
      const late = base.graph.edges.filter((e) => e.source !== "A");
      const pick = late[randomInt(random, 0, late.length - 1)];
      const input: GraphInput = {
        ...base,
        graph: {
          ...base.graph,
          edges: base.graph.edges.map((e) =>
            e === pick ? createEdge(e.source, e.target, -randomInt(random, 2, 6)) : e,
          ),
        },
        target: pick?.target ?? "F",
      };
      const { dist, path } = bellmanFord.run({ graph: input }, silentRecorder);
      const best = dist.get(input.target ?? "") ?? 0;
      return {
        ...figure(input, { isWeighted: true, showsSource: true, showsTarget: true }),
        statement: `The edge ${pick?.source} → ${pick?.target} has a negative weight. What is the shortest distance from ${input.source} to ${input.target}?`,
        ...numeric(best),
        hints: [
          "A longer path can be cheaper when it uses a negative edge.",
          `The edges into ${input.target} come from ${formatList(input.graph.edges.filter((e) => e.target === input.target).map((e) => e.source))}.`,
          "Find the distance of each of these vertices, add the weight of its edge, and take the smallest sum.",
        ],
        explanation: `The path ${path?.join(" → ") ?? ""} costs ${best}. Bellman-Ford finds it, because it never treats a distance as final too early.`,
      };
    },
  },
  {
    id: "mst-weight",
    title: "Connect everything",
    category: "Spanning trees",
    difficulty: "Beginner",
    objective: "Find the total weight of a minimum spanning tree.",
    related: ["kruskal", "prim"],
    create: (seed) => {
      const input = weighted(seed);
      const { total, edges } = kruskal.run({ graph: input }, silentRecorder);
      const sorted = [...input.graph.edges].sort((a, b) => a.weight - b.weight);
      return {
        ...figure(input, { isWeighted: true }),
        statement: "What is the total weight of a minimum spanning tree of this graph?",
        ...numeric(total),
        hints: [
          `A spanning tree of ${input.graph.vertices.length} vertices has ${input.graph.vertices.length - 1} edges and no cycle.`,
          `The cheapest edges are ${sorted
            .slice(0, 3)
            .map((e) => `${edgeName(e.source, e.target)} (${e.weight})`)
            .join(", ")}.`,
          "Take edges from cheapest to most expensive and leave out every edge that closes a cycle.",
        ],
        explanation: `One minimum spanning tree uses ${edges
          .map((id) => input.graph.edges.find((e) => e.id === id))
          .flatMap((e) => (e ? [`${edgeName(e.source, e.target)} (${e.weight})`] : []))
          .join(", ")}, in total ${total}.`,
      };
    },
  },
  {
    id: "mst-edges",
    title: "Pick the edges",
    category: "Spanning trees",
    difficulty: "Intermediate",
    objective: "Give the edges of a minimum spanning tree.",
    related: ["kruskal", "prim"],
    create: (seed) => {
      const input = weighted(seed);
      const ids = idsOf(input);
      const { total, edges } = kruskal.run({ graph: input }, silentRecorder);
      return {
        ...figure(input, { isWeighted: true }),
        statement: "Write down the edges of a minimum spanning tree.",
        kind: "text",
        format: "Edges separated by commas, for example AB, BD, CE",
        check: (answer) => {
          const given = readList(answer.toUpperCase().replace(/([A-Z])\s*[-–]\s*([A-Z])/g, "$1$2"));
          const sets = new UnionFind(ids);
          let weight = 0;
          const used = new Set<string>();
          for (const text of given) {
            const edge =
              text.length === 2 ? findEdge(input.graph, text[0] ?? "", text[1] ?? "") : undefined;
            if (!edge) return wrong(`${text} is not an edge of this graph.`);
            if (used.has(edge.id)) return wrong(`${text} appears twice.`);
            used.add(edge.id);
            if (!sets.union(edge.source, edge.target)) return wrong(`${text} closes a cycle.`);
            weight += edge.weight;
          }
          if (given.length !== ids.length - 1)
            return wrong(
              `A spanning tree of this graph has ${ids.length - 1} edges. You entered ${given.length}.`,
            );
          return weight === total
            ? right(`A spanning tree with the minimum weight ${total}.`)
            : wrong(`This is a spanning tree, but it weighs ${weight}. A lighter one exists.`);
        },
        hints: [
          "Every edge of the tree has to connect two parts that are not connected yet.",
          `The minimum total weight is ${total}.`,
          "Go through the edges from cheapest to most expensive, and keep those that connect two parts.",
        ],
        explanation:
          "When several edges have the same weight, different minimum spanning trees can exist. All of them have the same total weight, and all of them are accepted.",
        solution: edges
          .flatMap((id) => input.graph.edges.find((e) => e.id === id) ?? [])
          .map((e) => edgeName(e.source, e.target).replace("–", ""))
          .join(", "),
      };
    },
  },
  {
    id: "first-rejected",
    title: "The first edge too many",
    category: "Spanning trees",
    difficulty: "Advanced",
    objective: "Simulate Kruskal's algorithm until it rejects an edge.",
    related: ["kruskal", "union-find"],
    create: (seed) => {
      const base = weighted(seed);
      // Different weights leave only one possible order.
      const random = createRandom(seed);
      const order = shuffle(base.graph.edges, random);
      const edges = base.graph.edges.map((e) =>
        createEdge(e.source, e.target, order.indexOf(e) + 1),
      );
      const input = { ...base, graph: { ...base.graph, edges } };
      const sorted = [...edges].sort((a, b) => a.weight - b.weight);
      const sets = new UnionFind(idsOf(input));
      const rejected = sorted.find((e) => !sets.union(e.source, e.target));
      const name = (e: (typeof edges)[number]) => edgeName(e.source, e.target);
      const solution = rejected?.id ?? "none";
      return {
        ...figure(input, { isWeighted: true }),
        statement:
          "Kruskal's algorithm goes through all edges from cheapest to most expensive. Which edge is the first one it rejects?",
        kind: "edge",
        options: [...sorted]
          .sort((a, b) => compareLabels(name(a), name(b)))
          .map((e) => ({ value: e.id, label: `${name(e)}: ${e.weight}` })),
        check: (answer) => {
          if (answer === solution)
            return right(`${rejected ? name(rejected) : ""} closes the first cycle.`);
          const e = edges.find((x) => x.id === answer);
          if (!e) return wrong("Choose an edge.");
          return e.weight > (rejected?.weight ?? 0)
            ? wrong("A cheaper edge already closes a cycle.")
            : wrong(
                `When ${name(e)} is considered, its ends are not connected yet, so it is accepted.`,
              );
        },
        hints: [
          "An edge is rejected when its two ends are already connected by accepted edges.",
          `The edges in order are ${sorted.map(name).join(", ")}.`,
          "Add them one after the other and keep track of the connected parts.",
        ],
        explanation: `All cheaper edges connect different parts. ${rejected ? name(rejected) : ""} is the first one whose ends are already connected.`,
        solution,
      };
    },
  },
];
