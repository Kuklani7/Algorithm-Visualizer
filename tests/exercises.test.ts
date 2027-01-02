import { describe, expect, it } from "vitest";
import { defaultTask, newExercise } from "@/exercises/defaults";
import { prepareExercise } from "@/exercises/prepare";
import { exerciseSchema, TASK_TYPE_IDS, type Task } from "@/exercises/schema";

const prepare = (task: Task) => prepareExercise(task);
const check = async (
  task: Task,
  answer: Parameters<Awaited<ReturnType<typeof prepare>>["check"]>[0],
) => (await prepare(task)).check(answer);

describe("exercise templates", () => {
  it.each(TASK_TYPE_IDS)("%s can be used as it is, and survives JSON", async (type) => {
    const exercise = { ...newExercise(), task: defaultTask(type) };
    const copy = exerciseSchema.parse(JSON.parse(JSON.stringify(exercise)));
    const prepared = await prepare(copy.task);
    expect(prepared.question.length).toBeGreaterThan(10);
    expect(prepared.solution.length).toBeGreaterThan(0);
  });
  it.each(["traversal", "path", "spanning-tree", "complexity"] as const)(
    "%s accepts its own solution",
    async (type) => {
      const prepared = await prepare(defaultTask(type));
      expect(prepared.check(prepared.solution)).toMatchObject({ isCorrect: true });
      expect(prepared.check("nonsense").isCorrect).toBe(false);
    },
  );
});

describe("checking", () => {
  it("accepts alternative traversal orders and refuses impossible ones", async () => {
    const task = defaultTask("traversal");
    expect((await check(task, "A, D, C, B, G, F, E, H")).isCorrect).toBe(true);
    expect((await check(task, "A, E, B, C, D, F, G, H")).isCorrect).toBe(false);
    expect((await check(task, "A, B, C")).message).toContain("missing");
  });
  it("fills in a table cell by cell", async () => {
    const prepared = await prepare({ ...defaultTask("table"), hide: "last-cell" } as Task);
    if (prepared.input.kind !== "cells") throw new Error("Expected cells");
    const [cell = ""] = prepared.input.cells;
    expect(prepared.check({ [cell]: prepared.solution }).isCorrect).toBe(true);
    expect(prepared.check({ [cell]: "99" }).isCorrect).toBe(false);
    expect(prepared.check({}).isCorrect).toBe(false);
  });
  it("accepts infinity as a word", async () => {
    const prepared = await prepare({
      type: "table",
      algorithm: "floyd-warshall",
      values: {},
      hide: "half",
    });
    if (prepared.input.kind !== "cells") throw new Error("Expected cells");
    const values = prepared.solution.split(", ").map((v) => v.replace("∞", "inf"));
    const answer = Object.fromEntries(prepared.input.cells.map((c, i) => [c, values[i] ?? ""]));
    expect(prepared.check(answer).isCorrect).toBe(true);
  });
  it("accepts the next operation and the wrong statement", async () => {
    const next = await prepare(defaultTask("next-operation"));
    if (next.input.kind !== "options") throw new Error("Expected options");
    expect(next.input.options.filter((o) => next.check(o.value).isCorrect)).toHaveLength(1);
    expect((await check(defaultTask("find-error"), "2")).isCorrect).toBe(true);
    expect((await check(defaultTask("find-error"), "0")).isCorrect).toBe(false);
  });
  it("runs both sides for a counterexample", async () => {
    const task = defaultTask("counterexample");
    expect((await check(task, { coins: [1, 3, 4], amount: 6 })).isCorrect).toBe(true);
    expect((await check(task, { coins: [1, 5, 10], amount: 30 })).isCorrect).toBe(false);
  });
  it("accepts every graph with the properties", async () => {
    const task = defaultTask("construct");
    if (task.type !== "construct") throw new Error("Expected construct");
    expect((await check(task, { graph: task.example as never })).isCorrect).toBe(true);
    const prepared = await prepare(task);
    if (prepared.input.kind !== "input") throw new Error("Expected input");
    expect(prepared.check(prepared.input.initial).isCorrect).toBe(false);
  });
});

describe("exercises that cannot be used", () => {
  it.each<[string, Task]>([
    ["cycle", { type: "traversal", algorithm: "topological-sort", graph: cycle() }],
    ["undirected", { ...defaultTask("spanning-tree"), graph: cycle() } as Task],
    ["Mark at least one", { type: "find-error", statements: [st("a"), st("b")] }],
    ["does not exist", { type: "counterexample", problem: "coins", strategy: "none" }],
    ["before the last", { ...defaultTask("next-operation"), step: 4999 } as Task],
    ["does not fit", { ...defaultTask("construct"), vertices: 7 } as Task],
    ["Graph", { type: "path", graph: { graph: "<script>" } }],
  ])("says why: %s", async (reason, task) => {
    await expect(prepare(task)).rejects.toThrow(new RegExp(reason, "i"));
  });
});

const st = (text: string) => ({ text, isWrong: false });
function cycle() {
  const ids = ["A", "B", "C"];
  return {
    graph: {
      directed: true,
      vertices: ids.map((id, i) => ({ id, label: id, x: 100 * i, y: (i % 2) * 90 })),
      edges: ids.map((id, i) => {
        const target = ids[(i + 1) % 3] ?? "A";
        return { id: `${id}-${target}`, source: id, target, weight: 1 };
      }),
    },
    source: "A",
    target: null,
  };
}
