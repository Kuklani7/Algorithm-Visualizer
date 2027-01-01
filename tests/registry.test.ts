import { describe, expect, it } from "vitest";
import { ALL_ENTRIES, CATALOG, isAlgorithmId } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { defaultValues, execute } from "@/engine/execute";
import type { Field, FieldValue, Values } from "@/types/input";
import { createEdge, findEdge } from "@/utils/graph";
import { allSteps, lastStep, makeGraph } from "./helpers";

/** The smallest or largest value that the input panel lets through for a field. */
function extreme(field: Field, size: "smallest" | "largest"): FieldValue {
  const isMin = size === "smallest";
  const spread = (n: number, min: number, max: number) =>
    Array.from({ length: n }, (_, i) => max - ((i * 7) % (max - min + 1)));
  switch (field.type) {
    case "int":
      return isMin ? field.min : field.max;
    case "ints": {
      const values = spread(isMin ? field.minLength : field.maxLength, field.min, field.max);
      return field.sorted ? values.sort((a, b) => a - b) : values;
    }
    case "text":
      return isMin ? "" : "abcdefghijklmnopqrstuvwxyz".repeat(4).slice(0, field.maxLength);
    case "rows":
      return Array.from({ length: isMin ? 0 : field.maxLength }, () =>
        Object.fromEntries(
          field.columns.map((c, i) => [c.key, i === 1 ? c.max : Math.max(c.min, 1)]),
        ),
      );
    case "matrix":
      return Array.from({ length: isMin ? 1 : field.maxRows }, () =>
        spread(isMin ? 1 : field.maxColumns, field.min, field.max),
      );
    case "grid": {
      const [rows, columns] = isMin ? [1, 1] : [field.maxRows, field.maxColumns];
      return {
        walls: Array.from({ length: rows }, () => Array.from({ length: columns }, () => false)),
        start: [0, 0],
        goal: [rows - 1, columns - 1],
      };
    }
    case "graph": {
      const ids = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, isMin ? 1 : field.maxVertices);
      const graph = makeGraph(ids, "", field.default.graph.directed);
      const edges: ReturnType<typeof createEdge>[] = [];
      // Every pair, forward only, so that acyclic input stays acyclic.
      for (const a of ids)
        for (const b of ids)
          if (a < b && !findEdge({ ...graph, edges }, a, b)) edges.push(createEdge(a, b, 1));
      return { graph: { ...graph, edges }, source: "A", target: ids.at(-1) ?? null };
    }
    case "operations":
      return isMin ? [] : field.default;
    case "select":
    case "toggle":
      return field.default;
  }
}

/** A value outside the limits of a field, or null if it has none to break. */
function invalid(field: Field): FieldValue | null {
  switch (field.type) {
    case "int":
      return field.max + 1;
    case "ints":
      return Array.from({ length: field.maxLength + 1 }, () => field.min);
    case "text":
      return "a".repeat(field.maxLength + 1);
    case "rows":
      return Array.from({ length: field.maxLength + 1 }, () => field.default[0] ?? {});
    case "matrix":
      return [[field.max + 1]];
    case "graph":
      return field.needsSource
        ? { ...field.default, source: null }
        : { graph: makeGraph(""), source: null, target: null };
    case "operations":
      return Array.from(
        { length: field.maxLength + 1 },
        () => field.default[0] ?? { op: "", args: [] },
      );
    default:
      return null;
  }
}

describe("catalog", () => {
  it("links only to algorithms that exist, never to itself", () => {
    for (const { id, related } of ALL_ENTRIES) {
      expect(related.length).toBeGreaterThan(0);
      for (const other of related)
        expect(isAlgorithmId(other) && other !== id, `${id} → ${other}`).toBe(true);
    }
    expect(ALL_ENTRIES).toHaveLength(Object.keys(CATALOG).length);
  });
});

/** Guarantees that hold for every algorithm, checked on its default input. */
describe.each(ALL_ENTRIES)("$name", ({ id, view }) => {
  it("runs, explains every step, plays backward exactly and is deterministic", async () => {
    const algorithm = await loadAlgorithm(id);
    const { history, issue } = execute(algorithm, defaultValues(algorithm));
    expect(issue).toBeNull();
    expect(history.length).toBeGreaterThan(1);

    const steps = allSteps(history);
    const forward = steps.map((step) => JSON.stringify(step));
    steps.forEach((step, i) => {
      expect(step.index).toBe(i);
      expect(step.op).toBeTruthy();
      expect(step.text).toMatch(/[.?!]$/);
      expect(`${step.text}${step.formula ?? ""}${step.result ?? ""}`).not.toMatch(
        /undefined|NaN|\[object/,
      );
      expect(step.lines.length).toBeGreaterThan(0);
      for (const line of step.lines)
        expect(algorithm.pseudocode[line - 1], `line ${line}`).toBeTruthy();
      expect(step.views.some((v) => v.slot === "stage")).toBe(true);
      expect(history.summaries[i]).toEqual({ op: step.op, text: step.text });
    });
    expect(steps.some((step) => step.views.some((v) => v.kind === view))).toBe(true);
    expect(lastStep(history).result).toBeTruthy();

    for (let i = history.length - 1; i >= 0; i--)
      expect(JSON.stringify(history.at(i))).toBe(forward[i]);
    // Jumping around must not depend on what was read before.
    for (const i of [history.length - 1, 0, Math.floor(history.length / 2), 1])
      expect(JSON.stringify(history.at(i))).toBe(forward[i]);
    expect(
      allSteps(execute(algorithm, defaultValues(algorithm)).history).map((s) => JSON.stringify(s)),
    ).toEqual(forward);
  });

  it.each(["smallest", "largest"] as const)("handles the %s input", async (size) => {
    const algorithm = await loadAlgorithm(id);
    const values: Values = Object.fromEntries(
      Object.entries(algorithm.fields).map(([key, field]) => [key, extreme(field, size)]),
    );
    const { history, issue } = execute(algorithm, values);
    if (issue) {
      // A refusal must say why, and the allowed maximum must never hit the step limit.
      expect(issue.message).toMatch(/[.?!]$/);
      expect(issue.message).not.toMatch(/steps/);
      expect(history.length).toBe(0);
    } else {
      expect(lastStep(history).result).toBeTruthy();
      expect(JSON.stringify(lastStep(history))).not.toMatch(/undefined|NaN|\[object/);
    }
  });

  it("refuses input outside its limits with an explanation", async () => {
    const algorithm = await loadAlgorithm(id);
    let tried = 0;
    for (const [key, field] of Object.entries(algorithm.fields)) {
      const value = invalid(field);
      if (value === null) continue;
      tried++;
      const { history, issue } = execute(algorithm, {
        ...defaultValues(algorithm),
        [key]: value,
      });
      expect(issue?.message, key).toMatch(/[.?!]$/);
      expect(history.length).toBe(0);
    }
    if (view !== "grid") expect(tried).toBeGreaterThan(0);
  });
});
