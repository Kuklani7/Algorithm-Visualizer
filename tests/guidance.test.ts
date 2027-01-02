import { describe, expect, it } from "vitest";
import { getEntry, isAlgorithmId } from "@/algorithms/catalog";
import { loadAlgorithm } from "@/algorithms/loaders";
import { defaultValues, execute } from "@/engine/execute";
import { CORRECTNESS, phaseOf } from "@/learning/correctness";
import {
  answerQuestion,
  GUIDES,
  openQuestions,
  recommend,
  type Answers,
  type Guide,
} from "@/learning/recommend";
import { sampleValues } from "@/learning/samples";

/** Every way to answer a guide. */
function* complete(guide: Guide, answers: Answers = {}): Generator<Answers> {
  const next = openQuestions(guide, answers).find((q) => answers[q.id] === undefined);
  if (!next) yield answers;
  else
    for (const [value] of next.options)
      yield* complete(guide, answerQuestion(guide, answers, next.id, value));
}

describe.each(GUIDES.map((g) => [g.id, g] as const))("recommendations: %s", (_, guide) => {
  it("lead to one result for every combination, and every rule is used", () => {
    const used = new Set<string>();
    for (const answers of complete(guide)) {
      const result = recommend(guide, answers);
      expect(result, JSON.stringify(answers)).not.toBeNull();
      if (!result) continue;
      used.add(result.reason);
      const ids = [
        result.algorithm,
        ...result.alternatives.map(([id]) => id),
        ...result.unsuitable.map(([id]) => id),
      ];
      for (const id of ids) expect(isAlgorithmId(id)).toBe(true);
      expect(result.time).toBe(getEntry(result.algorithm).time);
      expect(result.assumptions.length).toBeGreaterThan(0);
      expect(result.alternatives.length).toBeGreaterThan(0);
      expect(result.alternatives.map(([id]) => id)).not.toContain(result.algorithm);
      expect(result.unsuitable.map(([id]) => id)).not.toContain(result.algorithm);
      expect(JSON.stringify(result)).not.toMatch(/always the (best|fastest)/i);
    }
    expect(used.size).toBe(guide.rules.length);
  });
  it("needs all answers", () => expect(recommend(guide, {})).toBeNull());
});

describe("recommendations", () => {
  const [graphs, sorting] = GUIDES;
  it("never suggest Dijkstra for negative weights", () => {
    for (const answers of complete(graphs!))
      if (answers.weights === "negative")
        expect(recommend(graphs!, answers)?.algorithm).not.toBe("dijkstra");
  });
  it("only suggest stable sorts when stability matters", () => {
    for (const answers of complete(sorting!))
      if (answers.stable === "yes")
        expect(getEntry(recommend(sorting!, answers)!.algorithm).stable).toBe(true);
  });
  it("drop answers that no longer apply", () => {
    let a = answerQuestion(graphs!, {}, "goal", "pair");
    a = answerQuestion(graphs!, a, "weights", "positive");
    a = answerQuestion(graphs!, a, "estimate", "yes");
    expect(answerQuestion(graphs!, a, "weights", "negative")).toEqual({
      goal: "pair",
      weights: "negative",
    });
    expect(answerQuestion(graphs!, a, "goal", "order")).toEqual({ goal: "order" });
  });
});

describe.each(CORRECTNESS.map((c) => [c.id, c] as const))("correctness of %s", (id, entry) => {
  it("has an invariant that holds at every step", async () => {
    const algorithm = await loadAlgorithm(id);
    const samples = [1, 2, 3, 4, 5, 6].map((s) => sampleValues(id, s));
    const inputs = [defaultValues(algorithm), ...samples.filter((v) => v !== null)];
    expect(inputs).toHaveLength(7);
    let checked = 0;
    for (const values of inputs) {
      const { history, issue } = execute(algorithm, values);
      expect(issue).toBeNull();
      for (let i = 0; i < history.length; i++) {
        const step = history.at(i);
        const result = step && entry.check(step, values);
        if (!result) continue;
        checked++;
        expect(result.holds, `${id} ${i}: ${step.op}: ${result.text}`).toBe(true);
        expect(result.text).not.toMatch(/undefined|NaN|Infinity/);
      }
    }
    expect(checked).toBeGreaterThan(20);
  });
  it("checks real statements at the end", async () => {
    const algorithm = await loadAlgorithm(id);
    const values = defaultValues(algorithm);
    const { history } = execute(algorithm, values);
    const last = history.at(history.length - 1);
    if (id === "dijkstra")
      expect(last && entry.check(last, values)?.text).toMatch(
        /^Final distances: A 0, B 5, C 2, D 7/,
      );
    if (id === "kruskal") expect(last && entry.check(last, values)?.text).toMatch(/weight 18/);
  });
  it("names the phases", () => {
    expect([phaseOf(0, 5), phaseOf(2, 5), phaseOf(4, 5)]).toEqual(Object.keys(entry.phases));
  });
});
