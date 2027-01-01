import { beforeEach, describe, expect, it } from "vitest";
import { selectGraph, useWorkspaceStore } from "@/store/workspace-store";
import { makeGraph, graphInput } from "./helpers";

const store = useWorkspaceStore;
const get = store.getState;
const graphOf = () => {
  const input = selectGraph(get());
  if (!input) throw new Error("No graph");
  return input;
};
const playToMiddle = () => {
  get().seek(6);
  get().play();
};
const expectReset = () => expect(get().playback).toEqual({ index: 0, isPlaying: false });

beforeEach(async () => {
  store.setState(store.getInitialState(), true);
  await get().open("bfs");
});

describe("graph editing", () => {
  it("rebuilds the execution and stops playback on every structural edit", () => {
    const edits = [
      () => get().addVertex({ x: 0, y: 0 }),
      () => get().remove({ kind: "edge", id: "A->B" }),
      () => get().remove({ kind: "vertex", id: "H" }),
      () => get().setEndpoint("source", "C"),
      () => get().setDirected(true),
      () => get().setWeight("A->C", 5),
      () => get().renameVertex("B", "Z"),
      () => get().replaceGraph(graphInput(makeGraph("ABCDEFG", "AB BC CD DE EF FG"))),
      () => get().undo(),
      () => get().redo(),
      () => get().resetValues(),
      () => get().clearGraph(),
    ];
    for (const edit of edits) {
      playToMiddle();
      const before = get().history;
      edit();
      expectReset();
      expect(get().history).not.toBe(before);
      expect(get().step).toEqual(get().history.at(0));
    }
  });

  it("keeps the execution when a vertex is only moved, and undoes a drag at once", () => {
    playToMiddle();
    const { history, playback, values } = get();
    get().moveVertex("A", { x: 1, y: 2 }, true);
    get().moveVertex("A", { x: 3, y: 4 }, false);
    expect(get().history).toBe(history);
    expect(get().playback).toBe(playback);
    get().undo();
    expect(get().values).toBe(values);
  });

  it("creates an edge from two picks and reports duplicates", () => {
    get().pickEdgeEndpoint("A");
    get().pickEdgeEndpoint("H");
    expect(graphOf().graph.edges).toHaveLength(11);
    get().pickEdgeEndpoint("H");
    get().pickEdgeEndpoint("A");
    expect(graphOf().graph.edges).toHaveLength(11);
    expect(get().notice).toContain("already connected");
  });

  it("falls back to another start vertex when the start is deleted", () => {
    get().remove({ kind: "vertex", id: "A" });
    expect(graphOf().source).toBe("B");
  });

  it("survives an empty graph and recovers when a vertex is added", () => {
    get().clearGraph();
    get().play();
    get().tick();
    expect(get().step).toBeNull();
    expect(get().issue?.message).toContain("empty");
    expectReset();
    get().addVertex({ x: 0, y: 0 });
    expect(graphOf().source).toBe("A");
    expect(get().step).not.toBeNull();
  });

  it("undoes and redoes, and drops the redo list after a new edit", () => {
    const original = get().values;
    get().addVertex({ x: 0, y: 0 });
    const edited = get().values;
    get().undo();
    expect(get().values).toBe(original);
    get().redo();
    expect(get().values).toBe(edited);
    get().undo();
    get().setDirected(true);
    expect(get().future).toHaveLength(0);
  });
});

describe("switching algorithms", () => {
  it("carries an edited graph to the next graph algorithm but not an untouched example", async () => {
    await get().open("dijkstra");
    const example = graphOf();
    await get().open("bellman-ford");
    expect(graphOf()).not.toEqual(example);
    get().replaceGraph(graphInput(makeGraph("ABC", "AB-2 BC3", true)));
    await get().open("dijkstra");
    expect(graphOf().graph.edges[0]?.weight).toBe(-2);
    expect(graphOf().target).toBe("C");
    // It explains the problem instead of changing the weights.
    expect(get().history.length).toBe(0);
    expect(get().issue?.suggestions).toContain("bellman-ford");
  });

  it("stops playback, and the last request wins when several overlap", async () => {
    playToMiddle();
    const first = get().open("merge-sort");
    expect(get().playback.isPlaying).toBe(false);
    const second = get().open("knapsack");
    await Promise.all([first, second]);
    expect(get().algorithmId).toBe("knapsack");
    expectReset();
  });

  it("keeps the input when the same algorithm is opened again", async () => {
    get().addVertex({ x: 0, y: 0 });
    const { values } = get();
    await get().open("bfs");
    expect(get().values).toBe(values);
  });
});

describe("playback", () => {
  it("keeps the step in sync with the index in both directions", () => {
    for (const index of [5, 2, 40, 0, 1000, -4]) {
      get().seek(index);
      expect(get().step?.index).toBe(get().playback.index);
    }
    get().play();
    const { history } = get();
    for (let i = 0; i < history.length + 5; i++) get().tick();
    expect(get().playback).toEqual({ index: history.length - 1, isPlaying: false });
  });

  it("changes speed without moving", () => {
    get().seek(4);
    const { step, playback } = get();
    get().setSpeed(4);
    expect(get()).toMatchObject({ speed: 4, step, playback });
  });
});

describe("data structures", () => {
  it("appends operations, plays the new one and can undo it", async () => {
    await get().open("stack");
    const log = () => get().values.log as readonly unknown[];
    const before = log().length;
    get().runOperation({ op: "push", args: [99] });
    expect(log()).toHaveLength(before + 1);
    expect(get().playback.isPlaying).toBe(true);
    expect(get().history.at(get().history.length - 1)?.result).toBe("Pushed 99");
    get().undo();
    expect(log()).toHaveLength(before);
  });

  it("refuses operations once the log is full", async () => {
    await get().open("stack");
    for (let i = 0; i < 100; i++) get().runOperation({ op: "peek", args: [] });
    expect(get().values.log).toHaveLength(80);
    expect(get().notice).toContain("80");
    expect(get().issue).toBeNull();
  });
});
