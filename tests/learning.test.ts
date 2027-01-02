import { describe, expect, it } from "vitest";
import { getEntry, type AlgorithmId } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { silentRecorder } from "@/engine/recorder";
import { CHALLENGES, getChallenge } from "@/learning/challenges";
import { AREAS, areaOf } from "@/learning/areas";
import * as manual from "@/learning/manual";
import { createPredictions, isCorrect, PREDICTABLE, showAnswer } from "@/learning/predictions";
import { readInteger, readList, type Hints } from "@/learning/question";
import { sampleGraph } from "@/learning/samples";
import { MinHeap } from "@/utils/min-heap";
import { buildAdjacencyList } from "@/utils/graph";

const SEEDS = Array.from({ length: 12 }, (_, i) => i);
const BROKEN = /undefined|NaN|Infinity|\[object|null/;
const expectHints = (hints: Hints, context: string) => {
  expect(hints).toHaveLength(3);
  for (const hint of hints) {
    expect(hint.length, context).toBeGreaterThan(10);
    expect(hint, context).not.toMatch(BROKEN);
  }
  expect(new Set(hints).size, context).toBe(3);
};

describe("reading answers", () => {
  it("accepts numbers and lists as people write them", () => {
    expect(readInteger(" 07 ")).toBe(7);
    expect(readInteger("−3")).toBe(-3);
    for (const text of ["", "2.5", "1e3", "x"]) expect(readInteger(text)).toBeNull();
    expect(readList("A, B C;D → E")).toEqual(["A", "B", "C", "D", "E"]);
  });
});

describe.each(PREDICTABLE)("predictions for %s", (id) => {
  it("asks questions whose answers follow from the execution", async () => {
    const algorithm = await loadAlgorithm(id);
    for (const seed of SEEDS) {
      const { runs, questions } = createPredictions(id, algorithm, seed);
      expect(questions.length, `seed ${seed}`).toBeGreaterThanOrEqual(2);
      for (const q of questions) {
        const context = `${id}, seed ${seed}: ${q.prompt}`;
        expect(runs[q.run]?.history.length, context).toBeGreaterThan(q.step + 1);
        expect(`${q.prompt} ${q.explanation} ${showAnswer(q)}`, context).not.toMatch(BROKEN);
        expectHints(q.hints, context);
        expect(q.correct.length, context).toBeGreaterThan(0);
        for (const c of q.correct) expect(isCorrect(q, c), context).toBe(true);
        if (q.options) {
          const values = q.options.map((o) => o.value);
          expect(values.length, context).toBeGreaterThan(1);
          for (const c of q.correct) expect(values, context).toContain(c);
          for (const o of q.options)
            expect(isCorrect(q, o.value), context).toBe(q.correct.includes(o.value));
        } else expect(isCorrect(q, String(Number(q.correct[0]) + 1)), context).toBe(false);
      }
    }
    expect(createPredictions(id, algorithm, 3)).toEqual(createPredictions(id, algorithm, 3));
  });
});

describe.each(manual.EXERCISES.map((e) => [e.id, e] as const))(
  "manual run of %s",
  (id, exercise) => {
    it("can be finished with every valid choice and explains the wrong ones", () => {
      for (const seed of SEEDS) {
        // Different ways through the exercise: always the first, the last or a mixed choice.
        for (const way of [0, 1, 2]) {
          let p = exercise.start(seed);
          let steps = 0;
          let before = -1;
          while (p.result === null) {
            const context = `${id}, seed ${seed}: ${p.prompt}`;
            expect(++steps, context).toBeLessThan(200);
            expect(p.accepts.length, context).toBeGreaterThan(0);
            expect(p.progress, context).toBeGreaterThanOrEqual(before);
            expect(p.progress, context).toBeLessThanOrEqual(1);
            before = p.progress;
            expectHints(p.hints, context);
            if (p.options) {
              const values = p.options.map((o) => o.value);
              expect(new Set(values).size, context).toBe(values.length);
              for (const a of p.accepts) expect(values, context).toContain(a);
              if (way === 0)
                for (const v of values.filter((x) => !p.accepts.includes(x)))
                  expect(p.reject(v), context).toMatch(/^.{15,}$/);
            }
            const at = way === 0 ? 0 : way === 1 ? p.accepts.length - 1 : steps % p.accepts.length;
            const choice = p.accepts[at] ?? "";
            expect(p.explain(choice), context).not.toMatch(BROKEN);
            p = p.next(choice);
          }
          expect(p.accepts).toEqual([]);
          expect(p.result).not.toMatch(BROKEN);
        }
      }
    });
  },
);

describe("manual results", () => {
  const finish = (id: string, seed: number) => {
    const exercise = manual.getExercise(id);
    if (!exercise) throw new Error(id);
    return manual.solve(manual.begin(exercise.start(seed)));
  };
  const result = (id: string, seed: number) =>
    manual.currentPosition(finish(id, seed)).result ?? "";
  const run = async (
    id: AlgorithmId,
    values: Parameters<Awaited<ReturnType<typeof loadAlgorithm>>["run"]>[0],
  ) => (await loadAlgorithm(id)).run(values, silentRecorder);

  it.each(SEEDS)("agree with the algorithms, seed %i", async (seed) => {
    const weighted = { graph: sampleGraph(seed, { maxWeight: 9 }) };
    const mst = (await run("kruskal", weighted)) as { total: number };
    expect(result("kruskal", seed)).toContain(`weight ${mst.total}`);
    expect(result("prim", seed)).toContain(`weight ${mst.total}`);

    const small = { graph: sampleGraph(seed, { vertices: 5, edges: 7, maxWeight: 9 }) };
    const { dist } = (await run("dijkstra", small)) as { dist: Map<string, number> };
    for (const [v, d] of dist) expect(result("dijkstra", seed)).toContain(`${v} ${d}`);

    const plain = { graph: sampleGraph(seed, { vertices: 6, edges: 8 }) };
    for (const id of ["bfs", "dfs"] as const) {
      const { order } = (await run(id, plain)) as { order: string[] };
      expect(result(id, seed)).toBe(`Order: ${order.join(" → ")}`);
    }
  });

  it("score first attempts, and keep mistakes after undo", () => {
    const start = manual.begin(manual.getExercise("binary-search")!.start(1));
    const position = manual.currentPosition(start);
    const wrong = position.options?.find((o) => !position.accepts.includes(o.value))?.value ?? "";
    let s = manual.answer(start, wrong);
    expect(s).toMatchObject({ mistakes: 1, feedback: { isCorrect: false } });
    expect(s.path).toHaveLength(1);
    s = manual.answer(s, position.accepts[0] ?? "");
    expect(s.feedback?.isCorrect).toBe(true);
    s = manual.undo(s);
    expect(s.log).toHaveLength(0);
    expect(manual.undo(s)).toBe(s);
    s = manual.answer(manual.takeHint(s), position.accepts[0] ?? "");
    expect(manual.score(s)).toEqual({ right: 0, total: 1 });
    expect(s.hints).toBe(1);
    const second = manual.currentPosition(s);
    s = manual.answer(s, second.accepts[0] ?? "");
    expect(manual.score(s)).toEqual({ right: 1, total: 2 });
    const shown = manual.solve(s);
    expect(manual.isFinished(shown)).toBe(true);
    expect(shown.wasRevealed).toBe(true);
    expect(manual.score(shown).right).toBe(1);
  });

  it("does not count text that is no number as a mistake", () => {
    const start = manual.begin(manual.getExercise("knapsack")!.start(1));
    const s = manual.answer(start, "abc");
    expect(s.mistakes).toBe(0);
    expect(s.feedback?.text).toBe("Enter a whole number.");
  });
});

describe("challenges", () => {
  it("cover all categories and difficulties", () => {
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    expect(new Set(CHALLENGES.map((c) => c.category))).toEqual(new Set(AREAS));
    expect(new Set(CHALLENGES.map((c) => c.difficulty)).size).toBe(3);
    expect(areaOf("dijkstra")).toBe("Shortest paths");
    expect(areaOf("kruskal")).toBe("Spanning trees");
    expect(areaOf("topological-sort")).toBe("Traversal");
    for (const c of CHALLENGES) for (const id of c.related) expect(getEntry(id).href).toBeTruthy();
  });

  it.each(CHALLENGES.map((c) => [c.id, c] as const))("%s accepts its solution", (_, challenge) => {
    for (const seed of [...SEEDS, 99, 12345]) {
      const context = `seed ${seed}`;
      const one = challenge.create(seed);
      expect(one.check(one.solution), context).toMatchObject({ isCorrect: true });
      expect(`${one.statement} ${one.explanation}`, context).not.toMatch(BROKEN);
      expectHints(one.hints, `${context} ${one.statement}`);
      expect(one.check("").isCorrect, context).toBe(false);
      expect(one.check("zz").isCorrect, context).toBe(false);
      expect(one.check("").message.length, context).toBeGreaterThan(5);
      if (one.options) {
        const correct = one.options.filter((o) => one.check(o.value).isCorrect);
        expect(
          correct.map((o) => o.value),
          context,
        ).toEqual([one.solution]);
      }
      if (one.kind === "number")
        expect(one.check(String(Number(one.solution) + 1)).isCorrect, context).toBe(false);
      const again = challenge.create(seed);
      expect(again.views).toEqual(one.views);
      expect(again.solution).toBe(one.solution);
    }
  });

  it("accept other valid answers and reject invalid ones", () => {
    const create = (id: string, seed: number) => {
      const c = getChallenge(id);
      if (!c) throw new Error(id);
      return c.create(seed);
    };
    for (const seed of SEEDS) {
      // Visiting neighbors backwards is a valid traversal too.
      const bfs = create("bfs-order", seed);
      const neighbors = buildAdjacencyList(bfs.graph!.graph);
      const order = [bfs.graph!.source ?? ""];
      for (const u of order)
        for (const { vertex } of [...(neighbors.get(u) ?? [])].reverse())
          if (!order.includes(vertex)) order.push(vertex);
      expect(bfs.check(order.join(" ")).isCorrect).toBe(true);
      expect(bfs.check(order.slice(0, -1).join(" ")).message).toMatch(/missing/);
      expect(bfs.check([...order].reverse().join(" ")).isCorrect).toBe(false);

      // Prim's algorithm finds a minimum spanning tree as well, maybe a different one.
      const mst = create("mst-edges", seed);
      const graph = mst.graph!.graph;
      const inTree = new Set(["A"]);
      const heap = new MinHeap<(typeof graph.edges)[number]>((a, b) => a.weight - b.weight);
      const chosen: string[] = [];
      const add = (v: string) => {
        inTree.add(v);
        for (const e of graph.edges) if (e.source === v || e.target === v) heap.push(e);
      };
      add("A");
      for (let e = heap.pop(); e; e = heap.pop()) {
        const next = [e.source, e.target].find((v) => !inTree.has(v));
        if (!next) continue;
        chosen.push(`${e.target}-${e.source}`);
        add(next);
      }
      expect(mst.check(chosen.join(", "))).toMatchObject({ isCorrect: true });
      expect(mst.check(chosen.slice(1).join(", ")).isCorrect).toBe(false);
    }
    const topological = create("topological-order", 1);
    expect(
      topological.check([...topological.solution.split(", ")].reverse().join(" ")).message,
    ).toMatch(/has to come before/);
    expect(create("break-greedy-coins", 0).check("1 7 10 / 14").isCorrect).toBe(true);
    expect(create("break-greedy-coins", 0).check("1 5 10 / 30").isCorrect).toBe(false);
    expect(create("break-earliest-start", 0).check("0-9, 1-2, 3-4").isCorrect).toBe(true);
    expect(create("break-earliest-start", 0).check("5-2").isCorrect).toBe(false);
  });
});
