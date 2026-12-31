import { describe, expect, it } from "vitest";
import { ALGORITHM_LIST } from "@/algorithms";
import { bfs } from "@/algorithms/graph/bfs";
import { dfs } from "@/algorithms/graph/dfs";
import { DEFAULT_GRAPH } from "@/data/default-graph";
import { createRandomGraph } from "@/utils/random-graph";
import { allSteps, lastStep, makeGraph, treeEdges } from "./helpers";

const order = (history: ReturnType<typeof bfs.run>) => lastStep(history).traversalOrder.join("");

describe.each(ALGORITHM_LIST)("$shortName, shared traversal behavior", (algorithm) => {
  it("returns an empty history for an empty graph or an unknown source", () => {
    expect(algorithm.run({ graph: makeGraph(""), source: null }).length).toBe(0);
    expect(algorithm.run({ graph: makeGraph("A"), source: "Z" }).length).toBe(0);
  });

  it("handles a single vertex", () => {
    const end = lastStep(algorithm.run({ graph: makeGraph("A"), source: "A" }));
    expect(end.traversalOrder).toEqual(["A"]);
    expect(end.vertexStatus).toEqual({ A: "completed" });
    expect(end.structure.items).toEqual([]);
  });

  it("terminates on cycles and visits each vertex once", () => {
    const graph = makeGraph("ABCD", ["AB", "BC", "CD", "DA", "AC"]);
    const end = lastStep(algorithm.run({ graph, source: "A" }));
    expect([...end.traversalOrder].sort()).toEqual(["A", "B", "C", "D"]);
    expect(treeEdges(end)).toHaveLength(3);
  });

  it("stays in the source's component and marks the rest unreachable", () => {
    const graph = makeGraph("ABCDE", ["AB", "CD"]);
    const end = lastStep(algorithm.run({ graph, source: "A" }));
    expect(end.traversalOrder).toEqual(["A", "B"]);
    expect(end.vertexStatus).toMatchObject({
      C: "unreachable",
      D: "unreachable",
      E: "unreachable",
    });
    expect(end.explanation).toContain("C, D and E");
  });

  it("follows directed edges forward only", () => {
    const graph = makeGraph("ABC", ["AB", "CA"], true);
    expect(order(algorithm.run({ graph, source: "A" }))).toBe("AB");
    expect(order(algorithm.run({ graph, source: "C" }))).toBe("CAB");
  });

  it("does not depend on the order in which edges or vertices were added", () => {
    const shuffled = {
      ...DEFAULT_GRAPH,
      vertices: [...DEFAULT_GRAPH.vertices].reverse(),
      edges: [...DEFAULT_GRAPH.edges].reverse(),
    };
    const expected = allSteps(algorithm.run({ graph: DEFAULT_GRAPH, source: "A" }));
    expect(allSteps(algorithm.run({ graph: shuffled, source: "A" }))).toEqual(expected);
  });

  it("only references pseudocode lines that exist and have text", () => {
    for (const step of allSteps(algorithm.run({ graph: DEFAULT_GRAPH, source: "A" }))) {
      expect(step.lines.length).toBeGreaterThan(0);
      for (const line of step.lines) expect(algorithm.pseudocode[line - 1]).toBeTruthy();
    }
  });

  it("holds its invariants on random graphs", () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      const graph = createRandomGraph(i % 2 === 0, random);
      const steps = allSteps(algorithm.run({ graph, source: "A" }));
      const end = steps[steps.length - 1]!;
      expect(new Set(end.traversalOrder).size).toBe(end.traversalOrder.length);
      expect(end.traversalOrder).toHaveLength(graph.vertices.length);
      expect(treeEdges(end)).toHaveLength(graph.vertices.length - 1);
      for (const step of steps) {
        const active = Object.values(step.edgeStatus).filter((s) => s === "active");
        const current = Object.values(step.vertexStatus).filter((s) => s === "current");
        expect(active.length).toBeLessThanOrEqual(1);
        expect(current.length).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("BFS", () => {
  const history = bfs.run({ graph: DEFAULT_GRAPH, source: "A" });

  it("visits the default graph level by level", () => {
    expect(order(history)).toBe("ABCDEFGH");
  });

  it("computes shortest distances in edges", () => {
    expect(lastStep(history).annotations).toEqual({
      A: "d=0",
      B: "d=1",
      C: "d=1",
      D: "d=1",
      E: "d=2",
      F: "d=2",
      G: "d=2",
      H: "d=3",
    });
  });

  it("marks vertices discovered on enqueue, so none is queued twice", () => {
    for (const step of allSteps(history)) {
      const queued = step.structure.items.map((item) => item.id);
      expect(new Set(queued).size).toBe(queued.length);
      for (const id of queued) expect(step.vertexStatus[id]).toBe("discovered");
    }
  });

  it("builds the BFS tree", () => {
    expect(treeEdges(lastStep(history))).toEqual(
      ["A->B", "A->C", "A->D", "B->E", "B->F", "C->G", "F->H"].sort(),
    );
  });
});

describe("DFS", () => {
  const history = dfs.run({ graph: DEFAULT_GRAPH, source: "A" });

  it("goes deep before going wide, unlike BFS", () => {
    expect(order(history)).toBe("ABEFCGDH");
  });

  it("backtracks to the caller after a dead end", () => {
    const steps = allSteps(dfs.run({ graph: makeGraph("ABC", ["AB", "AC"]), source: "A" }));
    const backtracks = steps.filter((s) => s.operation === "Backtrack");
    expect(backtracks).toHaveLength(2);
    expect(backtracks[0]).toMatchObject({
      current: "A",
      vertexStatus: { A: "current", B: "completed", C: "unvisited" },
    });
    expect(backtracks[0]?.structure.items.map((i) => i.id)).toEqual(["A"]);
  });

  it("exposes a call stack that is always a path in the graph ending at the current vertex", () => {
    const connected = new Set(
      DEFAULT_GRAPH.edges.flatMap((e) => [e.source + e.target, e.target + e.source]),
    );
    for (const step of allSteps(history)) {
      const stack = step.structure.items.map((i) => i.id);
      if (step.current) expect(stack[stack.length - 1]).toBe(step.current);
      for (let i = 1; i < stack.length; i++) {
        expect(connected.has(stack[i - 1]! + stack[i]!)).toBe(true);
      }
    }
  });
});
