import { beforeEach, describe, expect, it } from "vitest";
import { selectStep, usePlaygroundStore } from "@/store/playground-store";
import {
  addEdge,
  addVertex,
  MAX_VERTICES,
  nextLabel,
  removeVertex,
  setDirected,
} from "@/utils/graph";
import { makeGraph } from "./helpers";

describe("graph operations", () => {
  it("rejects duplicate edges and self-loops", () => {
    const graph = makeGraph("AB", ["AB"]);
    expect(addEdge(graph, "A", "B")).toBe(graph);
    expect(addEdge(graph, "B", "A")).toBe(graph);
    expect(addEdge(graph, "A", "A")).toBe(graph);
  });

  it("allows both directions in a directed graph and merges them when undirected", () => {
    const graph = addEdge(makeGraph("AB", ["AB"], true), "B", "A");
    expect(graph.edges).toHaveLength(2);
    expect(setDirected(graph, false).edges).toHaveLength(1);
  });

  it("removes incident edges with a vertex and reuses its label", () => {
    const graph = removeVertex(makeGraph("ABC", ["AB", "BC", "AC"]), "B");
    expect(graph.edges.map((e) => e.id)).toEqual(["A->C"]);
    expect(nextLabel(graph)).toBe("B");
  });

  it("enforces the vertex limit", () => {
    let graph = makeGraph("");
    for (let i = 0; i < MAX_VERTICES + 5; i++) graph = addVertex(graph, { x: i, y: 0 });
    expect(graph.vertices).toHaveLength(MAX_VERTICES);
  });
});

describe("playground store", () => {
  const store = usePlaygroundStore;
  beforeEach(() => store.setState(store.getInitialState(), true));

  const playToMiddle = () => {
    store.getState().seek(10);
    store.getState().play();
  };
  const expectReset = () =>
    expect(store.getState().playback).toEqual({ index: 0, isPlaying: false });

  it("resets playback on every structural edit", () => {
    const edits = [
      () => store.getState().addVertex({ x: 0, y: 0 }),
      () => store.getState().remove({ kind: "edge", id: "A->B" }),
      () => store.getState().remove({ kind: "vertex", id: "H" }),
      () => store.getState().setStart("C"),
      () => store.getState().setDirected(true),
      () => store.getState().setAlgorithm("dfs"),
      () => store.getState().randomize(),
      () => store.getState().resetGraph(),
      () => store.getState().clearGraph(),
    ];
    for (const edit of edits) {
      playToMiddle();
      const before = store.getState().history;
      edit();
      expectReset();
      expect(store.getState().history).not.toBe(before);
    }
  });

  it("keeps the execution when a vertex is only moved", () => {
    playToMiddle();
    const { history, playback } = store.getState();
    store.getState().moveVertex("A", { x: 1, y: 2 });
    expect(store.getState().history).toBe(history);
    expect(store.getState().playback).toBe(playback);
  });

  it("creates an edge from two picks and reports duplicates", () => {
    store.getState().pickEdgeEndpoint("A");
    store.getState().pickEdgeEndpoint("H");
    expect(store.getState().graph.edges).toHaveLength(11);
    store.getState().pickEdgeEndpoint("H");
    store.getState().pickEdgeEndpoint("A");
    expect(store.getState().graph.edges).toHaveLength(11);
    expect(store.getState().notice).toContain("already connected");
  });

  it("falls back to another start vertex when the start is deleted", () => {
    store.getState().remove({ kind: "vertex", id: "A" });
    expect(store.getState().startId).toBe("B");
  });

  it("survives an empty graph and recovers when a vertex is added", () => {
    store.getState().clearGraph();
    store.getState().play();
    store.getState().tick();
    expect(selectStep(store.getState())).toBeNull();
    expectReset();
    store.getState().addVertex({ x: 0, y: 0 });
    expect(store.getState().startId).toBe("A");
    expect(selectStep(store.getState())).not.toBeNull();
  });
});
