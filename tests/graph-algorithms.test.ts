import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as g from "@/algorithms/graph";
import { execute } from "@/engine/execute";
import { silentRecorder as silent } from "@/engine/recorder";
import type { Graph, GraphInput } from "@/types/graph";
import { buildAdjacencyList, findEdge } from "@/utils/graph";
import { arbitraryGraph, graphInput, makeGraph } from "./helpers";

const RUNS = { numRuns: 120 };
const anyDirection = (min: number, max: number) =>
  fc.boolean().chain((directed) => arbitraryGraph({ directed, min, max }));
const pathCost = (graph: Graph, path: readonly string[]) =>
  path.slice(1).reduce((sum, v, i) => {
    const edge = findEdge(graph, path[i] ?? "", v);
    if (!edge) throw new Error(`No edge ${path[i]}-${v}`);
    return sum + edge.weight;
  }, 0);
const isCycle = (graph: Graph, cycle: readonly string[]) =>
  cycle.every((v, i) => findEdge(graph, v, cycle[(i + 1) % cycle.length] ?? ""));
const reachable = (graph: Graph, from: string) => {
  const adjacency = buildAdjacencyList(graph);
  const seen = new Set([from]);
  for (const u of seen) for (const n of adjacency.get(u) ?? []) seen.add(n.vertex);
  return seen;
};
const normalize = (groups: readonly (readonly string[])[]) =>
  groups.map((c) => [...c].sort().join("")).sort();

describe("shortest paths", () => {
  it("Dijkstra and Bellman-Ford agree on nonnegative weights, zero included", () => {
    fc.assert(
      fc.property(anyDirection(0, 9), (graph) => {
        const a = g.dijkstra.run({ graph }, silent);
        const b = g.bellmanFord.run({ graph }, silent);
        expect(Object.fromEntries(a.dist)).toEqual(Object.fromEntries(b.dist));
        if (a.path) expect(pathCost(graph.graph, a.path)).toBe(a.dist.get(graph.target ?? ""));
      }),
      RUNS,
    );
  });

  it("Floyd-Warshall agrees with Bellman-Ford from every source, negative cycles included", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: true, min: -4, max: 9, maxVertices: 6 }), (graph) => {
        const all = g.floydWarshall.run({ graph }, silent);
        all.ids.forEach((source, i) => {
          const { dist } = g.bellmanFord.run({ graph: { ...graph, source } }, silent);
          expect(all.ids.map((_, j) => all.D[i]?.[j])).toEqual(all.ids.map((id) => dist.get(id)));
          all.ids.forEach((_, j) => {
            const d = all.D[i]?.[j] ?? Infinity;
            const path = all.path(i, j);
            if (Number.isFinite(d)) expect(path && pathCost(graph.graph, path)).toBe(d);
          });
        });
      }),
      RUNS,
    );
  });

  it("Bellman-Ford handles negative edges and stops early", () => {
    const { dist, path, rounds, affected } = g.bellmanFord.run(
      { graph: graphInput(makeGraph("ABCD", "AB4 AC5 CB-3 BD1", true), "A", "D") },
      silent,
    );
    expect(Object.fromEntries(dist)).toEqual({ A: 0, B: 2, C: 5, D: 3 });
    expect(path).toEqual(["A", "C", "B", "D"]);
    expect(rounds).toBeLessThanOrEqual(3);
    expect(affected.size).toBe(0);
  });

  it("Bellman-Ford marks exactly what a reachable negative cycle affects", () => {
    const graph = makeGraph("ABCDE", "AB1 BC-3 CB1 CD2 AE5", true);
    const { dist, affected, path } = g.bellmanFord.run(
      { graph: graphInput(graph, "A", "D") },
      silent,
    );
    expect([...affected].sort()).toEqual(["B", "C", "D"]);
    expect(dist.get("E")).toBe(5);
    expect(path).toBeNull();
  });

  it("Bellman-Ford ignores a negative cycle it cannot reach", () => {
    const { affected, dist } = g.bellmanFord.run(
      { graph: graphInput(makeGraph("ABCD", "AB1 CD-2 DC1", true)) },
      silent,
    );
    expect(affected.size).toBe(0);
    expect(dist.get("C")).toBe(Infinity);
  });

  it("Dijkstra rejects negative weights and suggests an alternative", () => {
    const { issue, history } = execute(g.dijkstra, {
      graph: graphInput(makeGraph("AB", "AB-1", true)),
    });
    expect(history.length).toBe(0);
    expect(issue?.suggestions).toContain("bellman-ford");
  });

  it("0-1 BFS agrees with Dijkstra and rejects other weights", () => {
    fc.assert(
      fc.property(anyDirection(0, 1), (graph) => {
        expect(Object.fromEntries(g.zeroOneBfs.run({ graph }, silent).dist)).toEqual(
          Object.fromEntries(g.dijkstra.run({ graph }, silent).dist),
        );
      }),
      RUNS,
    );
    expect(
      execute(g.zeroOneBfs, { graph: graphInput(makeGraph("AB", "AB2")) }).issue,
    ).not.toBeNull();
  });

  it("bidirectional BFS finds a shortest path", () => {
    fc.assert(
      fc.property(anyDirection(1, 1), (graph) => {
        const expected = g.bfs.run({ graph }, silent).dist.get(graph.target ?? "") ?? null;
        const { distance, path } = g.bidirectionalBfs.run({ graph }, silent);
        expect(distance).toBe(expected);
        if (path) {
          expect(path[0]).toBe(graph.source);
          expect(path.at(-1)).toBe(graph.target);
          expect(pathCost(graph.graph, path)).toBe(expected);
        }
      }),
      { numRuns: 300 },
    );
  });
});

describe("A*", () => {
  const grids = fc
    .tuple(fc.integer({ min: 1, max: 6 }), fc.integer({ min: 2, max: 6 }))
    .chain(([rows, columns]) =>
      fc.array(
        fc.array(
          fc.integer({ min: 0, max: 2 }).map((n) => n === 0),
          { minLength: columns, maxLength: columns },
        ),
        { minLength: rows, maxLength: rows },
      ),
    )
    .map((walls) => {
      const start = [0, 0] as const;
      const goal = [walls.length - 1, (walls[0]?.length ?? 1) - 1] as const;
      return {
        walls: walls.map((row, r) =>
          row.map((w, c) => w && !(r === 0 && c === 0) && !(r === goal[0] && c === goal[1])),
        ),
        start,
        goal,
      };
    });
  const bfsDistance = ({
    walls,
    start,
    goal,
  }: {
    walls: boolean[][];
    start: readonly [number, number];
    goal: readonly [number, number];
  }) => {
    const dist = new Map([[start.join(), 0]]);
    for (const [cell, d] of dist) {
      const [r = 0, c = 0] = cell.split(",").map(Number);
      for (const [x, y] of [
        [r + 1, c],
        [r - 1, c],
        [r, c + 1],
        [r, c - 1],
      ] as const) {
        if (walls[x]?.[y] === false && !dist.has(`${x},${y}`)) dist.set(`${x},${y}`, d + 1);
      }
    }
    return dist.get(goal.join()) ?? null;
  };

  it("matches BFS with every heuristic and never crosses a wall", () => {
    fc.assert(
      fc.property(grids, fc.constantFrom("manhattan", "euclidean", "zero"), (grid, heuristic) => {
        const { cost, path } = g.aStar.run({ grid, heuristic }, silent);
        expect(cost).toBe(bfsDistance(grid));
        path?.forEach(([r, c], i) => {
          expect(grid.walls[r]?.[c]).toBe(false);
          const before = path[i - 1];
          if (before) expect(Math.abs(before[0] - r) + Math.abs(before[1] - c)).toBe(1);
        });
      }),
      { numRuns: 200 },
    );
  });

  it("closes no more cells with Manhattan distance than with no heuristic", () => {
    const { grid } = g.aStar.fields;
    const run = (heuristic: string) =>
      g.aStar.run({ grid: grid.default, heuristic }, silent).closed;
    expect(run("manhattan")).toBeLessThan(run("zero"));
  });
});

describe("spanning trees", () => {
  const spanning = (graph: GraphInput) => ({
    prim: g.prim.run({ graph }, silent),
    kruskal: g.kruskal.run({ graph }, silent),
    components: g.connectedComponents.run({ graph }, silent).count,
  });

  it("Prim and Kruskal agree on weight and on the number of trees", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: false, min: -5, max: 9 }), (graph) => {
        const { prim, kruskal, components } = spanning(graph);
        expect(prim.total).toBe(kruskal.total);
        expect(prim.trees).toBe(components);
        expect(kruskal.trees).toBe(components);
        expect(prim.edges).toHaveLength(graph.graph.vertices.length - components);
      }),
      RUNS,
    );
  });

  it("matches the best of all spanning trees on small graphs", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: false, min: -5, max: 9, maxVertices: 5 }), (graph) => {
        const { edges, vertices } = graph.graph;
        const { prim, components } = spanning(graph);
        let best = Infinity;
        for (let mask = 0; mask < 1 << edges.length; mask++) {
          const subset = edges.filter((_, i) => mask & (1 << i));
          if (subset.length !== vertices.length - components) continue;
          const count = g.connectedComponents.run(
            { graph: { ...graph, graph: { ...graph.graph, edges: subset } } },
            silent,
          ).count;
          if (count === components)
            best = Math.min(
              best,
              subset.reduce((sum, e) => sum + e.weight, 0),
            );
        }
        expect(prim.total).toBe(best);
      }),
      { numRuns: 25 },
    );
  });

  it("refuses directed graphs but offers a conversion that works", () => {
    for (const algorithm of [g.prim, g.kruskal]) {
      const { issue } = execute(algorithm, { graph: graphInput(makeGraph("AB", "AB3", true)) });
      const patch = issue?.fixes?.[0]?.patch;
      if (!patch) throw new Error("Expected a fix");
      expect(execute(algorithm, patch).issue).toBeNull();
    }
  });
});

describe("graph structure", () => {
  it("bipartite checking returns a proper coloring or a real odd cycle", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: false, min: 1, max: 1 }), (graph) => {
        const { bipartite, cycle, color } = g.bipartiteCheck.run({ graph }, silent);
        if (bipartite)
          for (const e of graph.graph.edges)
            expect(color.get(e.source)).not.toBe(color.get(e.target));
        else {
          expect(cycle.length % 2).toBe(1);
          expect(new Set(cycle).size).toBe(cycle.length);
          expect(isCycle(graph.graph, cycle)).toBeTruthy();
        }
      }),
      { numRuns: 300 },
    );
  });

  it("finds a real cycle exactly when one exists", () => {
    fc.assert(
      fc.property(anyDirection(1, 1), (graph) => {
        const { cycle } = g.cycleDetection.run({ graph }, silent);
        const { directed, edges } = graph.graph;
        const expected = directed
          ? edges.some((e) => reachable(graph.graph, e.target).has(e.source))
          : edges.some((e) =>
              reachable({ ...graph.graph, edges: edges.filter((x) => x !== e) }, e.source).has(
                e.target,
              ),
            );
        expect(cycle !== null).toBe(expected);
        if (cycle) {
          expect(cycle.length).toBeGreaterThanOrEqual(directed ? 2 : 3);
          expect(new Set(cycle).size).toBe(cycle.length);
          expect(isCycle(graph.graph, cycle)).toBeTruthy();
        }
      }),
      { numRuns: 300 },
    );
  });

  it("topological order respects every edge, or a cycle is reported", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: true, min: 1, max: 1 }), (graph) => {
        const { order, cycle } = g.topologicalSort.run({ graph }, silent);
        const hasCycle = g.cycleDetection.run({ graph }, silent).cycle !== null;
        expect(cycle !== null).toBe(hasCycle);
        if (cycle) expect(isCycle(graph.graph, cycle)).toBeTruthy();
        else {
          expect(order).toHaveLength(graph.graph.vertices.length);
          for (const e of graph.graph.edges)
            expect(order.indexOf(e.source)).toBeLessThan(order.indexOf(e.target));
        }
      }),
      { numRuns: 300 },
    );
  });

  it("Kosaraju and Tarjan agree with mutual reachability", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: true, min: 1, max: 1 }), (graph) => {
        const ids = graph.graph.vertices.map((v) => v.id);
        const reach = new Map(ids.map((id) => [id, reachable(graph.graph, id)]));
        const expected = new Set(
          ids.map((a) => ids.filter((b) => reach.get(a)?.has(b) && reach.get(b)?.has(a)).join("")),
        );
        expect(normalize(g.kosaraju.run({ graph }, silent).components)).toEqual(
          [...expected].sort(),
        );
        expect(normalize(g.tarjan.run({ graph }, silent).components)).toEqual([...expected].sort());
      }),
      RUNS,
    );
  });

  it("breaks ties by label after a rename", () => {
    const graph = makeGraph("ABC", "AB AC");
    const renamed = {
      ...graph,
      vertices: graph.vertices.map((v) => (v.id === "B" ? { ...v, label: "Z" } : v)),
    };
    expect(g.bfs.run({ graph: graphInput(renamed) }, silent).order).toEqual(["A", "C", "B"]);
  });
});
