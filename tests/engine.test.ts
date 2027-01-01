import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { bfs } from "@/algorithms/graph";
import { bubbleSort } from "@/algorithms/sorting";
import { execute } from "@/engine/execute";
import { applyPatch, diff } from "@/engine/patch";
import { clampIndex, pause, play, restart, seek, stepDuration, tick } from "@/engine/playback";
import { MAX_STEPS, StepLimitError, TraceRecorder } from "@/engine/recorder";
import { MinHeap } from "@/utils/min-heap";
import { Queue } from "@/utils/queue";

const step = (value: unknown) => ({
  op: "Step",
  lines: [1],
  text: "Text.",
  vars: { value: String(value) },
  views: [],
});

describe("patches", () => {
  it("turn any JSON value into any other and leave the original alone", () => {
    fc.assert(
      fc.property(fc.jsonValue(), fc.jsonValue(), (a, b) => {
        const [before, after] = [JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))];
        const patch = diff(before, after);
        const copy = structuredClone(before);
        expect(patch ? applyPatch(before, patch) : before).toEqual(after);
        expect(before).toEqual(copy);
      }),
      { numRuns: 500 },
    );
  });

  it("share what did not change", () => {
    const before = { a: { deep: [1, 2] }, b: 1 };
    const patch = diff(before, { a: { deep: [1, 2] }, b: 2 });
    if (!patch) throw new Error("Expected a change");
    expect((applyPatch(before, patch) as typeof before).a).toBe(before.a);
  });
});

describe("execution history", () => {
  it("is unaffected by later mutation of the recorded state", () => {
    const recorder = new TraceRecorder();
    const cells = [{ value: 1, tone: "idle" as const }];
    const record = () =>
      recorder.step(() => ({ ...step(0), views: [{ kind: "array", title: "A", cells }] }));
    record();
    cells[0] = { value: 2, tone: "idle" };
    record();
    cells.push({ value: 3, tone: "idle" });
    record();
    const history = recorder.finish();
    const values = [0, 1, 2].map((i) =>
      history.at(i)?.views.map((v) => (v.kind === "array" ? v.cells.map((c) => c?.value) : [])),
    );
    expect(values).toEqual([[[1]], [[2]], [[2, 3]]]);
  });

  it("rebuilds any step in any order across checkpoints", () => {
    const recorder = new TraceRecorder();
    for (let i = 0; i < 150; i++) recorder.step(() => step(i));
    const history = recorder.finish();
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 149 })), (order) =>
        order.forEach((i) =>
          expect(history.at(i)).toMatchObject({ index: i, vars: { value: String(i) } }),
        ),
      ),
    );
    expect(history.at(-1)).toBeNull();
    expect(history.at(150)).toBeNull();
  });

  it("stops runaway executions with a readable message", () => {
    const recorder = new TraceRecorder();
    for (let i = 0; i < MAX_STEPS; i++) recorder.step(() => step(0));
    expect(() => recorder.step(() => step(0))).toThrow(StepLimitError);
    const worst = execute(bubbleSort, { values: Array.from({ length: 24 }, (_, i) => 24 - i) });
    expect(worst.issue).toBeNull();
    expect(worst.history.length).toBeLessThan(MAX_STEPS);
  });

  it("returns an issue instead of running invalid input", () => {
    const { history, issue } = execute(bfs, {
      graph: { graph: { directed: false, vertices: [], edges: [] }, source: null, target: null },
    });
    expect(history.length).toBe(0);
    expect(issue?.message).toContain("empty");
  });
});

describe("playback", () => {
  it("clamps to the available steps, including an empty history", () => {
    expect(clampIndex(-3, 10)).toBe(0);
    expect(clampIndex(99, 10)).toBe(9);
    expect(clampIndex(5, 0)).toBe(0);
  });

  it("stops when seeking or pausing", () => {
    expect(seek(4, 10)).toEqual({ index: 4, isPlaying: false });
    expect(pause({ index: 4, isPlaying: true })).toEqual({ index: 4, isPlaying: false });
  });

  it("plays to the last step and stops there", () => {
    let state = play({ index: 0, isPlaying: false }, 3);
    state = tick(state, 3);
    expect(state).toEqual({ index: 1, isPlaying: true });
    state = tick(state, 3);
    expect(state).toEqual({ index: 2, isPlaying: false });
    expect(tick(state, 3)).toBe(state);
  });

  it("starts over when played from the end", () => {
    expect(play({ index: 9, isPlaying: false }, 10)).toEqual({ index: 0, isPlaying: true });
    expect(restart(10)).toEqual({ index: 0, isPlaying: true });
  });

  it("refuses to play when there is nothing to advance through", () => {
    expect(play({ index: 0, isPlaying: false }, 0).isPlaying).toBe(false);
    expect(play({ index: 0, isPlaying: false }, 1).isPlaying).toBe(false);
  });

  it("scales step duration with speed", () => {
    expect(stepDuration(0.25)).toBe(4 * stepDuration(1));
    expect(stepDuration(4)).toBe(stepDuration(1) / 4);
  });
});

describe("queue and heap", () => {
  it("queue is first in, first out across internal compaction", () => {
    const queue = new Queue<number>();
    const out: (number | undefined)[] = [];
    for (let i = 0; i < 50; i++) {
      queue.enqueue(i);
      if (i % 3 === 0) out.push(queue.dequeue());
    }
    expect(queue.toArray()).toHaveLength(queue.size);
    while (queue.size > 0) out.push(queue.dequeue());
    expect(out).toEqual(Array.from({ length: 50 }, (_, i) => i));
    expect(queue.dequeue()).toBeUndefined();
  });

  it("heap pops in sorted order", () => {
    fc.assert(
      fc.property(fc.array(fc.integer()), (values) => {
        const heap = new MinHeap<number>((a, b) => a - b);
        values.forEach((v) => heap.push(v));
        const sorted = [...values].sort((a, b) => a - b);
        expect(heap.toSorted()).toEqual(sorted);
        expect(values.map(() => heap.pop())).toEqual(sorted);
        expect(heap.pop()).toBeUndefined();
      }),
    );
  });
});
