import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getGroup, GROUPS, PRESETS } from "@/compare/groups";
import { groupDefaults, relations, runLane, summarize } from "@/compare/run";
import * as sync from "@/compare/sync";
import type { Values } from "@/types/input";

const group = (id: string) => {
  const found = getGroup(id);
  if (!found) throw new Error(`No group ${id}`);
  return found;
};

describe("comparison registry", () => {
  it.each(PRESETS)("$name runs, and its lanes exist", (preset) => {
    const g = group(preset.group);
    const shared: Values = { ...groupDefaults(g), ...preset.values };
    const before = JSON.stringify(shared);
    const lanes = preset.lanes.map((id) => g.lanes.find((l) => l.id === id));
    expect(lanes.every(Boolean)).toBe(true);
    expect(lanes.length).toBeGreaterThanOrEqual(2);
    expect(lanes.length).toBeLessThanOrEqual(4);
    const runs = lanes.flatMap((l) => (l ? [runLane(g, l, shared)] : []));
    for (const run of runs) {
      expect(run.issue, run.lane.name).toBeNull();
      expect(run.answer).toBeTruthy();
      expect(run.answer).not.toMatch(/undefined|NaN|object/);
    }
    // Every metric is measured for at least one algorithm of the group.
    expect(g.metrics.some((_, m) => runs.some((r) => r.metrics[m]))).toBe(true);
    expect(JSON.stringify(shared)).toBe(before);

    const notes = relations(
      g,
      runs.map((r) => r.lane),
      shared,
    );
    expect(notes.length).toBeGreaterThan(0);
    const isComparable = notes.every(
      (n) => n.kind === "same" || (n.kind === "ties" && g.id !== "searching"),
    );
    if (isComparable) expect(new Set(runs.map((r) => r.answer)).size).toBe(1);
    expect(summarize(g, runs).length).toBeGreaterThan(0);
  });

  it("measures every metric somewhere in its group", () => {
    for (const g of GROUPS) {
      const runs = g.lanes.map((l) => runLane(g, l, groupDefaults(g)));
      g.metrics.forEach((metric, m) =>
        expect(
          runs.some((r) => r.metrics[m]),
          `${g.id}: ${metric.label}`,
        ).toBe(true),
      );
    }
  });

  it("calls BFS and Dijkstra equivalent only on equal weights", () => {
    const g = group("shortest-paths");
    const [dijkstra, , , bfs] = g.lanes;
    if (!dijkstra || !bfs) throw new Error("missing lane");
    expect(g.relate(bfs, dijkstra, groupDefaults(g)).kind).toBe("different");
    const unit = PRESETS.find((p) => p.id === "bfs-dijkstra")?.values ?? {};
    expect(g.relate(bfs, dijkstra, unit).kind).toBe("ties");
  });

  it("keeps lanes with unsuitable input apart from the others", () => {
    const g = group("sorting");
    const shared = { values: [3, -1, 2] };
    const radix = g.lanes.find((l) => l.id === "radix-sort");
    const merge = g.lanes.find((l) => l.id === "merge-sort");
    if (!radix || !merge) throw new Error("missing lane");
    expect(runLane(g, radix, shared).issue).not.toBeNull();
    expect(runLane(g, merge, shared).issue).toBeNull();
  });
});

describe("synchronized playback", () => {
  const lengths = [5, 11, 3];
  const at = (s: sync.SyncState) => sync.positions(s, lengths);

  it("advances by steps and keeps finished executions on their last step", () => {
    let s = sync.togglePlay(sync.initialSync("step", 3), lengths);
    const seen = [at(s)];
    while (s.isPlaying) {
      s = sync.tickClock(s, lengths);
      seen.push(at(s));
    }
    expect(seen).toHaveLength(11);
    expect(seen[3]).toEqual([3, 3, 2]);
    expect(seen.at(-1)).toEqual([4, 10, 2]);
  });

  it.each(["step", "progress"] as const)(
    "plays backward through the same states in %s mode",
    (mode) => {
      fc.assert(
        fc.property(
          fc.array(fc.integer({ min: 1, max: 60 }), { minLength: 2, maxLength: 4 }),
          (sizes) => {
            const last = sync.lastClock(sizes);
            const forward: number[][] = [];
            let s = sync.initialSync(mode, sizes.length);
            for (let i = 0; i <= last; i++) {
              forward.push(sync.positions(s, sizes));
              s = sync.seekClock(s, s.clock + 1, sizes);
            }
            s = sync.seekClock(s, last, sizes);
            expect(sync.positions(s, sizes)).toEqual(sizes.map((n) => n - 1));
            for (let i = last; i >= 0; i--) {
              expect(sync.positions(s, sizes)).toEqual(forward[i]);
              s = sync.seekClock(s, s.clock - 1, sizes);
            }
          },
        ),
      );
    },
  );

  it("moves only one execution in independent mode", () => {
    let s = sync.initialSync("independent", 3);
    s = sync.toggleLane(s, 1, 11);
    s = sync.tickLane(s, 1, 11);
    s = sync.tickLane(s, 0, 5);
    expect(at(s)).toEqual([0, 1, 0]);
    s = sync.seekLane(s, 2, 99, 3);
    expect(at(s)).toEqual([0, 1, 2]);
  });

  it("keeps positions when the mode changes", () => {
    const s = sync.seekClock(sync.initialSync("step", 3), 2, lengths);
    expect(at(sync.changeMode(s, "independent", lengths))).toEqual([2, 2, 2]);
    expect(at(sync.changeMode(s, "progress", lengths))).toEqual([4, 10, 2]);
  });

  it("survives executions without steps", () => {
    const s = sync.togglePlay(sync.initialSync("step", 2), [0, 0]);
    expect(s.isPlaying).toBe(false);
    expect(sync.positions(s, [0, 0])).toEqual([0, 0]);
  });
});
