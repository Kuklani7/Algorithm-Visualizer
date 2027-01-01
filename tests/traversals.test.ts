import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { bfs, dfs } from "@/algorithms/graph";
import { DEFAULT_GRAPH } from "@/data/default-graph";
import { execute } from "@/engine/execute";
import { silentRecorder } from "@/engine/recorder";
import type { Graph } from "@/types/graph";
import {
  allSteps,
  arbitraryGraph,
  edgesWithTone,
  findView,
  graphInput,
  lastStep,
  makeGraph,
  tonesOf,
} from "./helpers";

const traversals = [
  { name: "BFS", module: bfs },
  { name: "DFS", module: dfs },
];
const run = (module: typeof bfs | typeof dfs, graph: Graph, source = "A") => {
  const { history } = execute(module, { graph: graphInput(graph, source) });
  return {
    history,
    end: lastStep(history),
    order: module.run({ graph: graphInput(graph, source) }, silentRecorder).order,
  };
};

describe.each(traversals)("$name, shared traversal behavior", ({ module }) => {
  it("explains an empty graph or an unknown source instead of running", () => {
    for (const input of [graphInput(makeGraph(""), ""), graphInput(makeGraph("A"), "Z")]) {
      const { history, issue } = execute(module, { graph: input });
      expect(history.length).toBe(0);
      expect(issue?.message).toBeTruthy();
    }
  });

  it("handles a single vertex", () => {
    const { end, order } = run(module, makeGraph("A"));
    expect(order).toEqual(["A"]);
    expect(tonesOf(findView(end, "graph"))).toEqual({ A: "done" });
    expect(end.views.find((v) => v.kind === "sequence")).toMatchObject({ items: [] });
  });

  it("terminates on cycles and visits each vertex once", () => {
    const { end, order } = run(module, makeGraph("ABCD", "AB BC CD DA AC"));
    expect([...order].sort()).toEqual(["A", "B", "C", "D"]);
    expect(edgesWithTone(findView(end, "graph"), "done")).toHaveLength(3);
  });

  it("stays in the source's component and marks the rest unreachable", () => {
    const { end, order } = run(module, makeGraph("ABCDE", "AB CD"));
    expect(order).toEqual(["A", "B"]);
    expect(tonesOf(findView(end, "graph"))).toMatchObject({ C: "off", D: "off", E: "off" });
    expect(end.text).toContain("C, D and E");
  });

  it("follows directed edges forward only", () => {
    const graph = makeGraph("ABC", "AB CA", true);
    expect(run(module, graph).order.join("")).toBe("AB");
    expect(run(module, graph, "C").order.join("")).toBe("CAB");
  });

  it("does not depend on the order in which edges or vertices were added", () => {
    const shuffled = {
      ...DEFAULT_GRAPH,
      vertices: [...DEFAULT_GRAPH.vertices].reverse(),
      edges: [...DEFAULT_GRAPH.edges].reverse(),
    };
    expect(allSteps(run(module, shuffled).history)).toEqual(
      allSteps(run(module, DEFAULT_GRAPH).history),
    );
  });

  it("builds a spanning tree of the visited vertices on arbitrary graphs", () => {
    fc.assert(
      fc.property(
        fc.boolean().chain((directed) => arbitraryGraph({ directed, min: 1, max: 1 })),
        (input) => {
          const { end, order, history } = run(module, input.graph);
          expect(new Set(order).size).toBe(order.length);
          expect(edgesWithTone(findView(end, "graph"), "done")).toHaveLength(order.length - 1);
          for (const step of allSteps(history)) {
            const view = findView(step, "graph");
            expect(edgesWithTone(view, "compare").length).toBeLessThanOrEqual(1);
            expect(
              Object.values(tonesOf(view)).filter((tone) => tone === "current").length,
            ).toBeLessThanOrEqual(1);
          }
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe("BFS", () => {
  const { history, end, order } = run(bfs, DEFAULT_GRAPH);

  it("visits the default graph level by level", () => {
    expect(order.join("")).toBe("ABCDEFGH");
  });

  it("computes shortest distances in edges", () => {
    const { dist } = bfs.run({ graph: graphInput(DEFAULT_GRAPH) }, silentRecorder);
    expect(Object.fromEntries(dist)).toEqual({ A: 0, B: 1, C: 1, D: 1, E: 2, F: 2, G: 2, H: 3 });
    expect(findView(end, "graph").vertices.H?.note).toBe("d=3");
  });

  it("marks vertices discovered on enqueue, so none is queued twice", () => {
    for (const step of allSteps(history)) {
      const queued = findView(step, "sequence", "Queue").items;
      expect(new Set(queued.map((i) => i.label)).size).toBe(queued.length);
      for (const item of queued) expect(item.tone).toBe("frontier");
    }
  });

  it("builds the BFS tree", () => {
    expect(edgesWithTone(findView(end, "graph"), "done")).toEqual([
      "A->B",
      "A->C",
      "A->D",
      "B->E",
      "B->F",
      "C->G",
      "F->H",
    ]);
  });
});

describe("DFS", () => {
  const { history, order } = run(dfs, DEFAULT_GRAPH);

  it("goes deep before going wide, unlike BFS", () => {
    expect(order.join("")).toBe("ABEFCGDH");
  });

  it("backtracks to the caller after a dead end", () => {
    const steps = allSteps(run(dfs, makeGraph("ABC", "AB AC")).history);
    const backtracks = steps.filter((s) => s.op === "Backtrack");
    expect(backtracks).toHaveLength(2);
    const [first] = backtracks;
    if (!first) throw new Error("unreachable");
    expect(tonesOf(findView(first, "graph"))).toEqual({ A: "current", B: "done", C: "idle" });
    expect(findView(first, "sequence", "Call stack").items.map((i) => i.label)).toEqual([
      "VISIT(A)",
    ]);
  });

  it("exposes a call stack that is always a path ending at the current vertex", () => {
    const connected = new Set(
      DEFAULT_GRAPH.edges.flatMap((e) => [e.source + e.target, e.target + e.source]),
    );
    for (const step of allSteps(history)) {
      const stack = findView(step, "sequence", "Call stack").items.map((i) => i.id);
      const tones = tonesOf(findView(step, "graph"));
      const current = Object.keys(tones).find((id) => tones[id] === "current");
      if (current) expect(stack.at(-1)).toBe(current);
      for (let i = 1; i < stack.length; i++)
        expect(connected.has(`${stack[i - 1]}${stack[i]}`)).toBe(true);
    }
  });
});
