import { describe, expect, it } from "vitest";
import { ALGORITHM_LIST } from "@/algorithms";
import { DEFAULT_GRAPH } from "@/data/default-graph";
import { clampIndex, pause, play, restart, seek, stepDuration, tick } from "@/engine/playback";
import { Queue } from "@/utils/queue";
import { allSteps } from "./helpers";

describe("execution history", () => {
  it.each(ALGORITHM_LIST)(
    "$shortName restores identical steps when moving backward",
    (algorithm) => {
      const history = algorithm.run({ graph: DEFAULT_GRAPH, source: "A" });
      const forward = allSteps(history).map((step) => JSON.stringify(step));
      for (let i = history.length - 1; i >= 0; i--) {
        expect(JSON.stringify(history.at(i))).toBe(forward[i]);
      }
    },
  );

  it.each(ALGORITHM_LIST)("$shortName records frozen, independent snapshots", (algorithm) => {
    const steps = allSteps(algorithm.run({ graph: DEFAULT_GRAPH, source: "A" }));
    for (const step of steps) {
      expect(Object.isFrozen(step)).toBe(true);
      expect(Object.isFrozen(step.vertexStatus)).toBe(true);
      expect(Object.isFrozen(step.structure.items)).toBe(true);
    }
    expect(steps[0]?.traversalOrder).toEqual([]);
  });

  it("returns null outside its bounds", () => {
    const history = ALGORITHM_LIST[0]!.run({ graph: DEFAULT_GRAPH, source: "A" });
    expect(history.at(-1)).toBeNull();
    expect(history.at(history.length)).toBeNull();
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

describe("Queue", () => {
  it("is first in, first out across internal compaction", () => {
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
});
