import { describe, expect, it } from "vitest";
import { bellmanFord } from "@/algorithms/graph";
import { PROBLEMS, getProblem } from "@/counterexamples/problems";
import {
  inputFor,
  inputProblem,
  METHODS,
  minimizeCounterexample,
  NOT_FOUND,
  searchCounterexamples,
  type Method,
  type SearchHooks,
  type SearchOptions,
} from "@/counterexamples/search";
import { execute } from "@/engine/execute";
import { silentRecorder } from "@/engine/recorder";
import type { GraphInput } from "@/types/graph";
import { createRandom } from "@/utils/random";

const hooks = (patch: Partial<SearchHooks> = {}): SearchHooks => ({
  now: () => 0,
  pause: async () => undefined,
  isCancelled: () => false,
  onProgress: () => undefined,
  ...patch,
});
const options = (patch: Partial<SearchOptions> = {}): SearchOptions => ({
  method: "random",
  seed: 1,
  maxAttempts: 15_000,
  maxSize: 10,
  seconds: 10,
  wanted: 1,
  ...patch,
});
const pick = (id: string, strategyId?: string) => {
  const problem = getProblem(id);
  const strategy = problem?.strategies.find((s) => !strategyId || s.id === strategyId);
  if (!problem || !strategy) throw new Error(`${id} is missing`);
  return { problem, strategy };
};
const all = PROBLEMS.flatMap((problem) =>
  problem.strategies.map(
    (strategy) => [`${problem.id}, ${strategy.id}`, problem, strategy] as const,
  ),
);

describe.each(all)("%s", (_, problem, strategy) => {
  const examples = problem.examples.filter(
    (e) => !e.strategies || e.strategies.includes(strategy.id),
  );

  it("has a stored example that really fails", () => {
    expect(examples.length).toBeGreaterThan(0);
    for (const { values } of examples) {
      expect(inputProblem(problem, strategy, values)).toBeNull();
      const verdict = problem.judge(strategy.id, values);
      expect(verdict).not.toBeNull();
      const text = Object.values(verdict ?? {}).join(" ") + verdict?.decision.text;
      expect(text).not.toMatch(/undefined|NaN|Infinity/);
      // The decision points into the trace that is shown.
      const { history, issue } = execute(strategy.module, inputFor(strategy, values));
      expect(issue).toBeNull();
      expect(verdict?.decision.step).toBeLessThan(history.length);
    }
  });

  it("is found by a random search, reproducibly", async () => {
    const run = () =>
      searchCounterexamples(problem, strategy, options({ maxSize: problem.size.max }), hooks());
    const first = await run();
    expect(first.reason).toBe("found");
    expect(await run()).toEqual(first);
    for (const values of first.found) {
      expect(inputProblem(problem, strategy, values)).toBeNull();
      expect(problem.judge(strategy.id, values)).not.toBeNull();
    }
  });

  it("stays a counterexample while it is simplified", async () => {
    const { found } = await searchCounterexamples(
      problem,
      strategy,
      options({ seed: 7, maxSize: problem.size.max }),
      hooks(),
    );
    const [start] = found;
    if (!start) throw new Error("nothing found");
    const before = JSON.stringify(start);
    const result = minimizeCounterexample(problem, strategy, start);
    expect(JSON.stringify(start)).toBe(before);
    expect(result.isLocallyMinimal).toBe(true);
    expect(result.after).toBeLessThanOrEqual(result.before);
    expect(problem.judge(strategy.id, result.values)).not.toBeNull();
    expect(inputProblem(problem, strategy, result.values)).toBeNull();
    expect(minimizeCounterexample(problem, strategy, start)).toEqual(result);
    expect(minimizeCounterexample(problem, strategy, result.values).accepted).toBe(0);
  });

  it("does not change the input when it judges", () => {
    const random = createRandom(5);
    for (let i = 0; i < 100; i++) {
      const values = problem.random(random, problem.size.max);
      const before = JSON.stringify(values);
      if (!inputProblem(problem, strategy, values)) problem.judge(strategy.id, values);
      expect(JSON.stringify(values)).toBe(before);
    }
  });

  it("runs every method within its limits", async () => {
    for (const method of Object.keys(METHODS) as Method[]) {
      const result = await searchCounterexamples(
        problem,
        strategy,
        options({ method, maxAttempts: 300, wanted: 3 }),
        hooks(),
      );
      expect(result.tested).toBeLessThanOrEqual(300);
      expect(result.valid).toBeLessThanOrEqual(result.tested);
      expect(result.found.length).toBeLessThanOrEqual(3);
    }
  });
});

describe("judging", () => {
  /** The verdicts agree with the objective values, computed here without the engine. */
  const objective: Record<string, (output: unknown) => number> = {
    coins: (o) => {
      const list = Array.isArray(o) ? o : (o as { coins: number[] | null } | null)?.coins;
      return list ? list.length : Infinity;
    },
    knapsack: (o) => -(o as { total: number }).total,
    caching: (o) => (o as { misses: number }).misses,
    "fewest-edges": () => 0,
  };
  it.each(all.filter(([, p]) => ["coins", "knapsack", "caching"].includes(p.id)))(
    "%s fails exactly when its result is worse",
    (_, problem, strategy) => {
      const random = createRandom(11);
      let failures = 0;
      for (let i = 0; i < 400; i++) {
        const values = problem.random(random, problem.size.max);
        if (inputProblem(problem, strategy, values)) continue;
        const score = (t: typeof strategy | typeof problem.reference) =>
          objective[problem.id]?.(t.module.run(inputFor(t, values), silentRecorder)) ?? 0;
        const isWorse = score(strategy) > score(problem.reference);
        expect(problem.judge(strategy.id, values) !== null, problem.describe(values)).toBe(isWorse);
        if (isWorse) failures++;
      }
      expect(failures).toBeGreaterThan(0);
    },
  );

  it("finds the classic coin example first when it goes through small inputs", async () => {
    const { problem, strategy } = pick("coins");
    const { found } = await searchCounterexamples(
      problem,
      strategy,
      options({ method: "enumerate" }),
      hooks(),
    );
    expect(found[0]).toEqual({ coins: [1, 3, 4], amount: 6 });
    const verdict = problem.judge("largest", { coins: [1, 3, 4], amount: 6 });
    expect(verdict?.flawed).toBe("3 coins: 4 + 1 + 1");
    expect(verdict?.reference).toBe("2 coins: 3 + 3");
    expect(verdict?.decision.text).toMatch(/With 6 left to pay, it takes a 4/);
  });

  it("names the first irreversible mistake, not the first difference", () => {
    const { problem } = pick("coins");
    // 10 is part of the optimum 10 + 3 + 3. The mistake is the 4 after it.
    const verdict = problem.judge("largest", { coins: [1, 3, 4, 10], amount: 16 });
    expect(verdict?.decision.text).toMatch(/With 6 left to pay, it takes a 4/);
  });

  it("excludes graphs with a negative cycle", () => {
    const { problem, strategy } = pick("negative-edges");
    const random = createRandom(3);
    let excluded = 0;
    for (let i = 0; i < 300; i++) {
      const values = problem.random(random, 6);
      const cycle =
        bellmanFord.run({ graph: values.graph as GraphInput }, silentRecorder).affected.size > 0;
      if (cycle) {
        excluded++;
        expect(inputProblem(problem, strategy, values)).not.toBeNull();
      }
    }
    expect(excluded).toBeGreaterThan(0);
  });

  it("accepts inputs on which the strategies are right", () => {
    expect(
      pick("coins").problem.judge("largest", { coins: [1, 5, 10, 25], amount: 30 }),
    ).toBeNull();
    expect(
      pick("unsorted-search").problem.judge("binary", { values: [1, 2, 3], target: 2 }),
    ).toBeNull();
    expect(
      pick("pivots").problem.judge("median", { values: Array.from({ length: 16 }, (_, i) => i) }),
    ).toBeNull();
  });
});

describe("search limits", () => {
  const { problem, strategy } = pick("coins");
  it("stops at the number of attempts", async () => {
    const r = await searchCounterexamples(
      problem,
      strategy,
      options({ maxAttempts: 1, seed: 2 }),
      hooks(),
    );
    expect(r.tested).toBe(1);
  });
  it("stops when the time is up", async () => {
    let t = 0;
    const { problem: p, strategy: s } = pick("intervals", "conflicts");
    const r = await searchCounterexamples(
      p,
      s,
      options({ maxSize: 3, maxAttempts: 100_000 }),
      hooks({ now: () => (t += 4000) }),
    );
    expect(r.reason).toBe("time");
    expect(r.found).toEqual([]);
  });
  it("can be cancelled and reports progress", async () => {
    const seen: number[] = [];
    let calls = 0;
    const { problem: p, strategy: s } = pick("intervals", "conflicts");
    const r = await searchCounterexamples(
      p,
      s,
      options({ maxSize: 3 }),
      hooks({ isCancelled: () => ++calls > 3, onProgress: (x) => seen.push(x.tested) }),
    );
    expect(r.reason).toBe("cancelled");
    expect(seen).toEqual([0, 50, 100, 150]);
  });
  it("admits when nothing was found", async () => {
    const { problem: p, strategy: s } = pick("intervals", "conflicts");
    const r = await searchCounterexamples(
      p,
      s,
      options({ method: "enumerate", maxSize: 2 }),
      hooks(),
    );
    expect(r.found).toEqual([]);
    expect(r.reason).toBe("exhausted");
    expect(NOT_FOUND).toBe("No counterexample was found within the selected search limits.");
  });
});
