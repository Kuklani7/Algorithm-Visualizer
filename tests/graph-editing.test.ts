import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { edgeGeometry, placeLabels, VERTEX_RADIUS } from "@/components/visualization/geometry";
import { layoutTree } from "@/components/visualization/tree-layout";
import { GRAPH_TEMPLATES } from "@/data/graph-templates";
import {
  addEdge,
  addVertex,
  labelProblem,
  MAX_VERTICES,
  nextLabel,
  removeVertex,
  renameVertex,
  setDirected,
  setEdgeWeight,
} from "@/utils/graph";
import { describeGraph } from "@/utils/graph-info";
import { exportGraph, importGraph } from "@/utils/graph-json";
import { createRandomGraph, graphOptionsProblem, maxEdges } from "@/utils/random-graph";
import { arbitraryGraph, graphInput, makeGraph } from "./helpers";

describe("graph operations", () => {
  it("rejects duplicate edges and self-loops", () => {
    const graph = makeGraph("AB", "AB");
    expect(addEdge(graph, "A", "B")).toBe(graph);
    expect(addEdge(graph, "B", "A")).toBe(graph);
    expect(addEdge(graph, "A", "A")).toBe(graph);
  });

  it("allows both directions in a directed graph and merges them when undirected", () => {
    const graph = addEdge(makeGraph("AB", "AB", true), "B", "A");
    expect(graph.edges).toHaveLength(2);
    expect(setDirected(graph, false).edges).toHaveLength(1);
  });

  it("removes incident edges with a vertex and reuses its label", () => {
    const graph = removeVertex(makeGraph("ABC", "AB BC AC"), "B");
    expect(graph.edges.map((e) => e.id)).toEqual(["A->C"]);
    expect(nextLabel(graph)).toBe("B");
  });

  it("enforces the vertex limit", () => {
    let graph = makeGraph("");
    for (let i = 0; i < MAX_VERTICES + 5; i++) graph = addVertex(graph, { x: i, y: 0 });
    expect(graph.vertices).toHaveLength(MAX_VERTICES);
  });

  it("renames vertices without breaking edges, and refuses names in use", () => {
    const graph = renameVertex(makeGraph("AB", "AB"), "A", "X1");
    expect(graph.vertices[0]).toMatchObject({ id: "A", label: "X1" });
    expect(graph.edges[0]?.source).toBe("A");
    expect(labelProblem(graph, "B", "X1")).toContain("already");
    expect(labelProblem(graph, "B", "")).toBeTruthy();
    expect(labelProblem(graph, "B", "LONG")).toBeTruthy();
  });

  it("accepts zero and negative weights", () => {
    const graph = makeGraph("AB", "AB4");
    expect(setEdgeWeight(graph, "A->B", 0).edges[0]?.weight).toBe(0);
    expect(setEdgeWeight(graph, "A->B", -3).edges[0]?.weight).toBe(-3);
  });
});

describe("graph JSON", () => {
  it("restores exactly what was exported", () => {
    fc.assert(
      fc.property(arbitraryGraph({ directed: true, min: -9, max: 9 }), (input) => {
        expect(importGraph(exportGraph(input))).toEqual(input);
      }),
    );
  });

  it.each([
    ["not json", "JSON"],
    ["{}", "graph"],
    ['{"graph":{"directed":true,"vertices":[],"edges":[{"source":"A","target":"B"}]}}', "connect"],
    ['{"graph":{"directed":"no","vertices":[],"edges":[]}}', "directed"],
    ['{"graph":{"directed":true,"vertices":[{"id":"A","label":"A","x":1}],"edges":[]}}', "numeric"],
  ])("explains why %s is refused", (json, reason) => {
    expect(() => importGraph(json)).toThrow(reason);
  });
});

describe("random graphs", () => {
  it("respect every option", () => {
    const options = fc.record({
      vertices: fc.integer({ min: 1, max: MAX_VERTICES }),
      edges: fc.integer({ min: 0, max: 60 }),
      minWeight: fc.integer({ min: -9, max: 0 }),
      maxWeight: fc.integer({ min: 0, max: 9 }),
      seed: fc.nat(),
      directed: fc.boolean(),
      connected: fc.boolean(),
      acyclic: fc.boolean(),
    });
    fc.assert(
      fc.property(options, (o) => {
        fc.pre(graphOptionsProblem(o) === null);
        const graph = createRandomGraph(o);
        const info = describeGraph(graph);
        expect(createRandomGraph(o)).toEqual(graph);
        expect(info).toMatchObject({ vertices: o.vertices, edges: o.edges });
        expect(info.components === 1).toBe(o.connected);
        if (o.acyclic) expect(info.hasCycle).toBe(false);
        for (const { weight } of graph.edges) {
          expect(weight).toBeGreaterThanOrEqual(o.minWeight);
          expect(weight).toBeLessThanOrEqual(o.maxWeight);
        }
      }),
      { numRuns: 40 },
    );
    // Every graph runs the layout simulation twice.
  }, 30_000);

  it("explain contradicting options", () => {
    const base = {
      vertices: 5,
      edges: 5,
      minWeight: 1,
      maxWeight: 9,
      seed: 1,
      directed: false,
      connected: true,
      acyclic: false,
    };
    expect(graphOptionsProblem(base)).toBeNull();
    expect(graphOptionsProblem({ ...base, edges: 3 })).toContain("at least 4");
    expect(graphOptionsProblem({ ...base, edges: 11 })).toContain(`at most ${maxEdges(5, false)}`);
    expect(graphOptionsProblem({ ...base, acyclic: true })).toContain("directed");
    expect(graphOptionsProblem({ ...base, minWeight: 10 })).toContain("minimum");
  });
});

describe("templates", () => {
  const info = (name: string) => {
    const template = GRAPH_TEMPLATES.find((t) => t.name === name);
    if (!template) throw new Error(`No template ${name}`);
    return describeGraph(template.input.graph);
  };
  it("have the properties their names promise", () => {
    expect(GRAPH_TEMPLATES).toHaveLength(12);
    expect(info("Complete graph").density).toBe(1);
    expect(info("Dense graph").density).toBeGreaterThan(0.7);
    expect(info("Sparse graph").density).toBeLessThan(0.4);
    expect(info("Disconnected graph").components).toBeGreaterThan(1);
    expect(info("DAG").hasCycle).toBe(false);
    expect(info("Graph with a cycle").hasCycle).toBe(true);
    expect(info("Negative weights, no negative cycle").hasNegativeEdge).toBe(true);
    expect(info("Reachable negative cycle")).toMatchObject({
      hasNegativeEdge: true,
      hasCycle: true,
    });
    expect(info("Grid graph")).toMatchObject({ vertices: 12, edges: 17 });
  });
});

describe("layout", () => {
  it("keeps weight labels off vertices, even where diagonals cross", () => {
    for (const { input } of GRAPH_TEMPLATES) {
      const { directed, vertices, edges } = input.graph;
      const at = new Map(vertices.map((v) => [v.id, v]));
      const geometries = edges.flatMap((e) => {
        const [a, b] = [at.get(e.source), at.get(e.target)];
        return a && b ? [edgeGeometry(a, b, { directed, curved: false })] : [];
      });
      for (const p of placeLabels(geometries, vertices)) {
        for (const v of vertices)
          expect(Math.hypot(v.x - p.x, v.y - p.y)).toBeGreaterThan(VERTEX_RADIUS + 4);
      }
    }
  });

  it("never overlaps tree nodes and keeps children on their side", () => {
    const tree = fc.letrec((tie) => ({
      node: fc.record({
        left: fc.option(tie("node"), { maxDepth: 4 }),
        right: fc.option(tie("node"), { maxDepth: 4 }),
      }),
    })).node;
    fc.assert(
      fc.property(tree, (root) => {
        const nodes: { id: string; label: string; tone: "idle"; children: (string | null)[] }[] =
          [];
        const walk = (value: unknown): string | null => {
          if (typeof value !== "object" || value === null) return null;
          const id = String(nodes.length);
          const node = {
            id,
            label: `${id}00`,
            tone: "idle" as const,
            children: [] as (string | null)[],
          };
          nodes.push(node);
          const { left, right } = value as { left: unknown; right: unknown };
          const children = [walk(left), walk(right)];
          if (children.some((c) => c !== null)) node.children = children;
          return id;
        };
        walk(root);
        const { placed, width } = layoutTree(nodes, ["0"]);
        const all = [...placed.values()];
        expect(all).toHaveLength(nodes.length);
        for (const a of all) {
          expect(a.x - a.width / 2).toBeGreaterThanOrEqual(0);
          expect(a.x + a.width / 2).toBeLessThanOrEqual(width);
          for (const b of all) {
            if (a !== b && a.y === b.y)
              expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual((a.width + b.width) / 2);
          }
          const [left, right] = a.node.children;
          if (left) expect(placed.get(left)?.x).toBeLessThan(a.x);
          if (right) expect(placed.get(right)?.x).toBeGreaterThan(a.x);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("can export any input it can draw", () => {
    expect(JSON.parse(exportGraph(graphInput(makeGraph("AB", "AB2"))))).toMatchObject({
      format: "algoscope-graph",
      version: 1,
    });
  });
});
