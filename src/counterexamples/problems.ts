/** The problems with their flawed strategies. To add one, implement the type and list it. */
import { coinChange, knapsack, weightedIntervalScheduling } from "@/algorithms/dynamic-programming";
import { bellmanFord, dijkstra } from "@/algorithms/graph";
import { intervalScheduling, offlineCaching } from "@/algorithms/greedy";
import { parseRequests } from "@/algorithms/greedy/offline-caching";
import { graphField } from "@/algorithms/shared/graph-trace";
import { parseIntervals } from "@/algorithms/shared/intervals";
import { linearSearch } from "@/algorithms/searching";
import { mergeSort, quickSort } from "@/algorithms/sorting";
import { generateNumbers } from "@/benchmark/datasets";
import * as sorts from "@/benchmark/raw/sorts";
import { createOps } from "@/benchmark/types";
import { execute } from "@/engine/execute";
import { silentRecorder } from "@/engine/recorder";
import * as strategies from "@/strategies";
import type { GraphInput, VertexId } from "@/types/graph";
import type { Row, Values } from "@/types/input";
import { createEdge, labelsOf } from "@/utils/graph";
import { randomInt, shuffle } from "@/utils/random";
import * as optimum from "./optimum";
import { simplerGraphs, simplerNumbers, simplerRows, smaller, sum, withoutOne } from "./shrinking";
import type { CounterexampleProblem, Verdict } from "./types";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// A. Coins

const coins: CounterexampleProblem = {
  id: "coins",
  title: "Coin change with the largest coin first",
  category: "greedy",
  kind: "wrong answer",
  question: "Does paying the largest coin that fits always use the fewest coins?",
  fields: {
    coins: strategies.greedyCoins.fields.coins,
    amount: strategies.greedyCoins.fields.amount,
  },
  strategies: [
    {
      id: "largest",
      name: "Largest coin first",
      module: strategies.greedyCoins,
      idea: "A large coin covers more of the amount, so taking it should save coins.",
      assumption:
        "It assumes that the largest coin is part of some optimal payment. For many coin systems that is true, such as 1, 5, 10, 25, but it does not follow from the problem.",
      conclusion:
        "Greedy is optimal for some coin systems. For an arbitrary one, use dynamic programming or prove that the system allows greedy.",
      time: "O(A + c log c)",
      space: "O(1)",
    },
  ],
  reference: {
    name: "Coin change by dynamic programming",
    entry: "coin-change",
    module: coinChange,
    why: "It tries every coin as the last one for every amount, so it cannot miss a better combination.",
  },
  examples: [
    { values: { coins: [1, 3, 4], amount: 6 } },
    { values: { coins: [1, 5, 10, 12], amount: 15 } },
  ],
  size: { max: 20, label: "Largest coin" },
  *enumerate(maxSize) {
    for (let top = 3; top <= maxSize; top++)
      for (let middle = 2; middle < top; middle++)
        for (let amount = top + 1; amount <= Math.min(40, 2 * top); amount++)
          yield { coins: [1, middle, top], amount };
  },
  random(random, maxSize) {
    const kinds = randomInt(random, 2, 4);
    const others = Array.from({ length: kinds }, () => randomInt(random, 2, Math.max(3, maxSize)));
    return {
      coins: [...new Set([1, ...others])].sort((a, b) => a - b),
      amount: randomInt(random, 2, 40),
    };
  },
  measure: ({ coins: c, amount }) => [
    (c as number[]).length,
    sum(c as number[]) + (amount as number),
  ],
  *shrink(values) {
    const list = values.coins as number[];
    for (const next of withoutOne(list)) yield { ...values, coins: next };
    for (const amount of smaller(values.amount as number, 1)) yield { ...values, amount };
    for (const next of simplerNumbers(list, 1))
      if (new Set(next).size === next.length) yield { ...values, coins: next };
  },
  judge(_, values) {
    const list = values.coins as number[];
    const amount = values.amount as number;
    const paid = strategies.greedyCoins.run({ coins: list, amount }, silentRecorder);
    const best = coinChange.run({ coins: list, amount }, silentRecorder);
    if (!best || (paid.coins && paid.coins.length <= best.length)) return null;
    const fewest = optimum.fewestCoins(list, amount);
    const at = paid.decisions.findIndex(
      (d) => 1 + (fewest[d.before - d.coin] ?? Infinity) > (fewest[d.before] ?? Infinity),
    );
    const mistake = paid.decisions[at];
    if (!mistake) return null;
    const rest = fewest[mistake.before - mistake.coin] ?? Infinity;
    return {
      flawed: paid.coins
        ? `${plural(paid.coins.length, "coin")}: ${paid.coins.join(" + ")}`
        : "Gets stuck and cannot pay the amount",
      reference: `${plural(best.length, "coin")}: ${[...best].sort((a, b) => b - a).join(" + ")}`,
      difference: paid.coins
        ? `${plural(paid.coins.length - best.length, "coin")} more than necessary`
        : "No payment at all, although one exists",
      decision: {
        step: mistake.step,
        text: `With ${mistake.before} left to pay, it takes a ${mistake.coin}. ${
          rest === Infinity
            ? `The remaining ${mistake.before - mistake.coin} cannot be paid with these coins`
            : `After that, at least ${plural(rest, "more coin")} ${rest === 1 ? "is" : "are"} needed, ${rest + 1} in total`
        }. ${plural(fewest[mistake.before] ?? 0, "coin")} would be enough for ${mistake.before}.`,
      },
    };
  },
  describe: (v) => `Coins ${(v.coins as number[]).join(", ")}. Amount ${String(v.amount)}`,
};

// B. Knapsack

const itemsOf = (values: Values) =>
  (values.items as Row[]).map((i) => ({ weight: i.weight ?? 1, value: i.value ?? 0 }));

const knapsackProblem: CounterexampleProblem = {
  id: "knapsack",
  title: "0/1 knapsack with a greedy rule",
  category: "greedy",
  kind: "wrong answer",
  question: "Is there a simple order in which taking whatever fits gives the largest value?",
  fields: knapsack.fields,
  strategies: (["value", "weight", "ratio"] as const).map((rule) => ({
    id: rule,
    name: strategies.KNAPSACK_RULES[rule].name,
    module: strategies.greedyKnapsack(rule),
    idea: {
      value: "The most valuable items contribute most, so they should go first.",
      weight: "Light items leave the most room, so more of them fit.",
      ratio: "Every unit of weight should bring as much value as possible.",
    }[rule],
    assumption: {
      value: "It ignores how much room a valuable item takes away from several others.",
      weight: "It ignores value, so many light items can be worth less than one heavy one.",
      ratio:
        "It assumes that the capacity can always be filled well afterwards. Items cannot be divided, so a good ratio can leave room that nothing fits into.",
    }[rule],
    conclusion: {
      value: "Taking the most valuable item first is not safe. Use dynamic programming.",
      weight:
        "It is optimal only when all items have the same value. Use dynamic programming otherwise.",
      ratio:
        "The same rule is optimal for the fractional knapsack, where items can be divided. For whole items, use dynamic programming.",
    }[rule],
    time: "O(n log n)",
    space: "O(n)",
  })),
  reference: {
    name: "0/1 knapsack by dynamic programming",
    entry: "knapsack",
    module: knapsack,
    why: "It compares taking and leaving every item for every capacity.",
  },
  examples: [
    {
      strategies: ["ratio"],
      values: {
        items: [
          { weight: 3, value: 5 },
          { weight: 2, value: 3 },
          { weight: 2, value: 3 },
        ],
        capacity: 4,
      },
    },
    {
      strategies: ["value"],
      values: {
        items: [
          { weight: 4, value: 5 },
          { weight: 2, value: 4 },
          { weight: 2, value: 4 },
        ],
        capacity: 4,
      },
    },
    {
      strategies: ["weight"],
      values: {
        items: [
          { weight: 1, value: 1 },
          { weight: 4, value: 9 },
        ],
        capacity: 4,
      },
    },
  ],
  size: { max: 8, label: "Most items" },
  *enumerate(maxSize) {
    for (let capacity = 2; capacity <= 5; capacity++)
      for (let w1 = 1; w1 <= capacity; w1++)
        for (let v1 = 1; v1 <= 4; v1++)
          for (let w2 = 1; w2 <= capacity; w2++)
            for (let v2 = 1; v2 <= 6; v2++) {
              const items = [
                { weight: w1, value: v1 },
                { weight: w2, value: v2 },
              ];
              yield { items, capacity };
              if (maxSize >= 3) yield { items: [...items, { weight: w2, value: v2 }], capacity };
            }
  },
  random(random, maxSize) {
    const items = Array.from({ length: randomInt(random, 2, Math.max(2, maxSize)) }, () => ({
      weight: randomInt(random, 1, 10),
      value: randomInt(random, 1, 20),
    }));
    return { items, capacity: randomInt(random, 3, 20) };
  },
  measure: (v) => [
    itemsOf(v).length,
    sum(itemsOf(v).flatMap((i) => [i.weight, i.value])) + (v.capacity as number),
  ],
  *shrink(values) {
    for (const items of simplerRows(values.items as Row[], { weight: 1, value: 1 }))
      yield { ...values, items };
    for (const capacity of smaller(values.capacity as number, 1)) yield { ...values, capacity };
  },
  judge(strategy, values) {
    const flawed = knapsackProblem.strategies.find((s) => s.id === strategy)?.module;
    if (!flawed) return null;
    const items = itemsOf(values);
    const capacity = values.capacity as number;
    const greedy = flawed.run(values, silentRecorder) as ReturnType<
      ReturnType<typeof strategies.greedyKnapsack>["run"]
    >;
    const best = knapsack.run({ items, capacity }, silentRecorder);
    if (greedy.total >= best.total) return null;
    const taken = new Set<number>();
    for (const d of greedy.decisions) {
      taken.add(d.item);
      const chosen = [...taken].map((i) => items[i]).filter((i) => i !== undefined);
      const left = capacity - chosen.reduce((s, i) => s + i.weight, 0);
      const reachable =
        chosen.reduce((s, i) => s + i.value, 0) +
        optimum.bestKnapsack(
          items.filter((_, i) => !taken.has(i)),
          left,
        );
      if (reachable < best.total)
        return {
          flawed: `Value ${greedy.total} with ${itemNames(greedy.chosen)}`,
          reference: `Value ${best.total} with ${itemNames(best.chosen)}`,
          difference: `${best.total - greedy.total} less value than possible`,
          decision: {
            step: d.step,
            text: `It takes item ${d.item + 1}. With that item in the knapsack, the best that can still be reached is ${reachable}, while ${best.total} is possible without it.`,
          },
        };
    }
    return null;
  },
  describe: (v) =>
    `Capacity ${String(v.capacity)}. Items (weight, value): ${itemsOf(v)
      .map((i) => `(${i.weight}, ${i.value})`)
      .join(", ")}`,
};
const itemNames = (chosen: readonly number[]) =>
  chosen.length === 0
    ? "no items"
    : `${chosen.length === 1 ? "item" : "items"} ${chosen.map((i) => i + 1).join(", ")}`;

// C and D. Intervals

function intervalProblem(isWeighted: boolean): CounterexampleProblem {
  const rules = isWeighted ? (["end"] as const) : (["start", "duration", "conflicts"] as const);
  const score = (values: Values, chosen: readonly number[]) => {
    const all = parseIntervals(values.intervals as Row[]);
    return chosen.reduce((s, i) => s + (isWeighted ? (all[i]?.weight ?? 0) : 1), 0);
  };
  const show = (values: Values, chosen: readonly number[]) => {
    const all = parseIntervals(values.intervals as Row[]);
    const names = [...chosen]
      .sort((a, b) => (all[a]?.start ?? 0) - (all[b]?.start ?? 0))
      .map((i) => all[i]?.label);
    return `${isWeighted ? `Total weight ${score(values, chosen)}` : plural(chosen.length, "interval")}: ${names.join(", ")}`;
  };
  const problem: CounterexampleProblem = {
    id: isWeighted ? "weighted-intervals" : "intervals",
    title: isWeighted
      ? "Weighted intervals by earliest finish"
      : "Interval scheduling with another rule",
    category: "greedy",
    kind: "wrong answer",
    question: isWeighted
      ? "Earliest finish first gives the most intervals. Does it also give the largest total weight?"
      : "Which order of selecting intervals gives the largest number of compatible ones?",
    fields: isWeighted ? weightedIntervalScheduling.fields : intervalScheduling.fields,
    strategies: rules.map((rule) => ({
      id: rule,
      name: isWeighted
        ? "Earliest finish first, weights ignored"
        : strategies.INTERVAL_RULES[rule].name,
      module: strategies.greedyIntervals(rule, isWeighted),
      idea: {
        start: "Starting as early as possible wastes no time.",
        duration: "Short intervals leave the most room for others.",
        conflicts:
          "An interval that is in the way of few others should be harmless. Ties go to the earliest finish, then to the earliest start.",
        end: "Finishing early leaves the most time, and it is optimal without weights.",
      }[rule],
      assumption: {
        start:
          "It assumes that an early start is worth keeping, even if the interval lasts so long that it blocks many others.",
        duration:
          "It assumes that a short interval costs little. A short one that overlaps two long ones replaces both of them.",
        conflicts:
          "It counts conflicts without asking whether the conflicting intervals could be selected together at all.",
        end: "It assumes that all intervals are worth the same. With weights, one late interval can be worth more than several early ones.",
      }[rule],
      conclusion: isWeighted
        ? "The exchange argument for earliest finish compares numbers of intervals, not weights. With weights, use dynamic programming."
        : "Only the earliest finish can be exchanged into every optimal solution without losing an interval. Use earliest finish first.",
      time: "O(n²)",
      space: "O(n)",
    })),
    reference: isWeighted
      ? {
          name: "Weighted interval scheduling by dynamic programming",
          entry: "weighted-interval-scheduling",
          module: weightedIntervalScheduling,
          why: "For every interval it compares the best solution with it and without it.",
        }
      : {
          name: "Earliest finish first",
          entry: "interval-scheduling",
          module: intervalScheduling,
          why: "The interval that finishes first leaves at least as much room as any other first choice.",
        },
    examples: isWeighted
      ? [{ values: { intervals: rows([0, 3, 2], [2, 8, 9], [8, 10, 3]) } }]
      : [
          { strategies: ["start"], values: { intervals: rows([0, 10], [1, 3], [4, 7]) } },
          { strategies: ["duration"], values: { intervals: rows([0, 5], [4, 7], [6, 11]) } },
          {
            strategies: ["conflicts"],
            values: {
              intervals: rows(
                [0, 3],
                [4, 7],
                [8, 11],
                [12, 15],
                [6, 9],
                [2, 5],
                [2, 5],
                [2, 5],
                [10, 13],
                [10, 13],
                [10, 13],
              ),
            },
          },
        ],
    size: { max: 12, label: "Most intervals" },
    *enumerate(maxSize) {
      const all: Row[] = [];
      for (let end = 1; end <= 6; end++)
        for (let start = 0; start < end; start++)
          for (const weight of isWeighted ? [1, 3] : [1])
            all.push({ start, end, ...(isWeighted && { weight }) });
      for (const a of all)
        for (const b of all) {
          if (isWeighted) yield { intervals: [a, b] };
          if (maxSize >= 3) for (const c of all) yield { intervals: [a, b, c] };
        }
    },
    random(random, maxSize) {
      if (!isWeighted && random() < 0.3)
        return { intervals: shuffle(chain(random, maxSize), random) };
      const length = randomInt(random, 3, Math.max(3, maxSize));
      const end = Math.min(40, 2 * length);
      const list: Row[] = [];
      while (list.length < length) {
        const last = list.at(-1);
        // Repeated intervals are what makes counting conflicts go wrong.
        if (last && random() < 0.35) {
          list.push(last);
          continue;
        }
        const start = randomInt(random, 0, end - 1);
        list.push({
          start,
          end: Math.min(40, start + randomInt(random, 1, 4)),
          ...(isWeighted && { weight: randomInt(random, 1, 10) }),
        });
      }
      return { intervals: shuffle(list, random) };
    },
    measure: (v) => [
      (v.intervals as Row[]).length,
      sum((v.intervals as Row[]).flatMap((r) => Object.values(r))),
    ],
    *shrink(values) {
      const list = values.intervals as Row[];
      const limits = { start: 0, end: 1, ...(isWeighted && { weight: 1 }) };
      for (const intervals of simplerRows(list, limits)) yield { intervals };
      // Moving everything to the left keeps all overlaps.
      const shift = Math.min(...list.map((r) => r.start ?? 0));
      if (shift > 0)
        yield {
          intervals: list.map((r) => ({
            ...r,
            start: (r.start ?? 0) - shift,
            end: (r.end ?? 0) - shift,
          })),
        };
    },
    judge(strategy, values) {
      const flawed = problem.strategies.find((s) => s.id === strategy)?.module;
      if (!flawed) return null;
      const all = parseIntervals(values.intervals as Row[]).map((i) =>
        isWeighted ? i : { ...i, weight: 1 },
      );
      const { decisions, chosen } = flawed.run(values, silentRecorder) as ReturnType<
        ReturnType<typeof strategies.greedyIntervals>["run"]
      >;
      const input = { intervals: values.intervals as Row[] };
      const best = isWeighted
        ? weightedIntervalScheduling.run(input, silentRecorder).chosen
        : intervalScheduling.run(input, silentRecorder);
      const target = score(values, best);
      if (score(values, chosen) >= target) return null;
      let remaining = all;
      let value = 0;
      for (const d of decisions) {
        const picked = all[d.item];
        if (!picked) continue;
        value += picked.weight;
        remaining = remaining.filter((i) => i !== picked && !strategies.overlap(i, picked));
        const reachable = value + optimum.bestSchedule(remaining);
        if (reachable < target)
          return {
            flawed: show(values, chosen),
            reference: show(values, best),
            difference: isWeighted
              ? `${target - score(values, chosen)} less weight than possible`
              : `${plural(target - chosen.length, "interval")} fewer than possible`,
            decision: {
              step: d.step,
              text: `It selects ${picked.label} [${picked.start}, ${picked.end}). From here on, at most ${isWeighted ? `a total weight of ${reachable}` : plural(reachable, "interval")} can be reached, while ${target} ${isWeighted ? "is" : "are"} possible.`,
            },
          };
      }
      return null;
    },
    describe: (v) =>
      parseIntervals(v.intervals as Row[])
        .map((i) => `${i.label} [${i.start}, ${i.end})${isWeighted ? ` weight ${i.weight}` : ""}`)
        .join(", "),
  };
  return problem;
}
/** Intervals in a row and, across each gap between two of them, up to three that block both. */
function chain(random: () => number, maxSize: number): Row[] {
  const length = randomInt(random, 2, 3);
  const links = randomInt(random, 3, 5);
  const list = Array.from({ length: links }, (_, i) => ({
    start: i * (length + 1),
    end: i * (length + 1) + length,
  }));
  for (let i = 1; i < links; i++)
    for (let copies = randomInt(random, 0, 3); copies > 0; copies--)
      list.push({ start: i * (length + 1) - 2, end: i * (length + 1) + 1 });
  return list.slice(0, Math.max(3, maxSize));
}
function rows(...list: readonly (readonly [number, number, number?])[]): Row[] {
  return list.map(([start, end, weight]) => ({
    start,
    end,
    ...(weight !== undefined && { weight }),
  }));
}

// E and F. Shortest paths

type Triple = readonly [string, string, number];
/** Vertices on a circle. The page arranges a graph once it has been found. */
function makeGraph(ids: readonly string[], edges: readonly Triple[], directed = true): GraphInput {
  return {
    graph: {
      directed,
      vertices: ids.map((id, i) => {
        const angle = (2 * Math.PI * i) / ids.length + Math.PI;
        return {
          id,
          label: id,
          x: Math.round(300 + 180 * Math.cos(angle)),
          y: Math.round(200 + 130 * Math.sin(angle)),
        };
      }),
      edges: edges.map(([a, b, w]) => createEdge(a, b, w)),
    },
    source: "A",
    target: ids.at(-1) ?? "A",
  };
}
const LETTERS = "ABCDEFGHIJ".split("");
const graphOf = (values: Values) => values.graph as GraphInput;

function* smallGraphs(weights: readonly number[]): Generator<Values> {
  const choices = [null, ...weights];
  const ids = ["A", "B", "C"];
  for (const ab of choices)
    for (const ac of choices)
      for (const bc of choices)
        for (const cb of choices) {
          const edges = (
            [
              ["A", "B", ab],
              ["A", "C", ac],
              ["B", "C", bc],
              ["C", "B", cb],
            ] as const
          ).flatMap(([a, b, w]): Triple[] => (w === null ? [] : [[a, b, w]]));
          yield { graph: makeGraph(ids, edges) };
        }
}
function randomGraph(random: () => number, maxSize: number, weight: () => number): Values {
  const n = randomInt(random, 3, Math.max(3, maxSize));
  const ids = LETTERS.slice(0, n);
  const edges = new Map<string, Triple>();
  const add = (i: number, j: number) => {
    const [a, b] = [ids[i] ?? "A", ids[j] ?? "A"];
    if (i !== j && !edges.has(a + b)) edges.set(a + b, [a, b, weight()]);
  };
  for (let v = 1; v < n; v++) add(randomInt(random, 0, v - 1), v);
  for (let k = 0; k < n; k++) add(randomInt(random, 0, n - 1), randomInt(random, 1, n - 1));
  return { graph: makeGraph(ids, [...edges.values()]) };
}
const graphParts: Pick<CounterexampleProblem, "measure" | "shrink" | "describe" | "size"> = {
  size: { max: 8, label: "Most vertices" },
  measure: (v) => {
    const { graph } = graphOf(v);
    return [graph.vertices.length + graph.edges.length, sum(graph.edges.map((e) => e.weight))];
  },
  *shrink(values) {
    for (const graph of simplerGraphs(graphOf(values))) yield { graph };
  },
  describe: (v) => {
    const { graph, source, target } = graphOf(v);
    const name = labelsOf(graph);
    return `From ${name.get(source ?? "")} to ${name.get(target ?? "")}. Edges ${graph.edges
      .map(
        (e) =>
          `${name.get(e.source)}${graph.directed ? "→" : "–"}${name.get(e.target)} (${e.weight})`,
      )
      .join(", ")}`;
  },
};
const shownDistance = (d: number | undefined) =>
  d === undefined || d === Infinity ? "no path" : String(d);

const negativeEdges: CounterexampleProblem = {
  id: "negative-edges",
  title: "Dijkstra's algorithm with negative edges",
  category: "graphs",
  kind: "wrong answer",
  question: "Can Dijkstra's algorithm be used when some edges have negative weights?",
  fields: {
    graph: graphField(
      makeGraph(
        ["A", "B", "C"],
        [
          ["A", "B", 2],
          ["A", "C", 3],
          ["C", "B", -2],
        ],
      ),
      { weighted: true, needsSource: true },
    ),
  },
  strategies: [
    {
      id: "label-setting",
      name: "Dijkstra's algorithm without its check",
      module: strategies.labelSetting,
      idea: "The closest vertex is made final, because every other path is already longer.",
      assumption:
        "It assumes that a path never gets cheaper by going further. A negative edge breaks that, because a vertex that is farther away can lead to a cheaper path.",
      conclusion:
        "With negative edges and no negative cycle, use Bellman-Ford. Adding a constant to all weights does not help, because it changes paths with more edges by a larger amount.",
      time: "O((V + E) log V)",
      space: "O(V + E)",
    },
  ],
  reference: {
    name: "Bellman-Ford",
    entry: "bellman-ford",
    module: bellmanFord,
    why: "It never declares a distance final early. It relaxes every edge until nothing changes.",
  },
  examples: [
    {
      values: {
        graph: makeGraph(
          ["A", "B", "C"],
          [
            ["A", "B", 2],
            ["A", "C", 3],
            ["C", "B", -2],
          ],
        ),
      },
    },
  ],
  ...graphParts,
  enumerate: () => smallGraphs([1, 3, -2]),
  random: (random, maxSize) =>
    randomGraph(random, maxSize, () =>
      random() < 0.25 ? -randomInt(random, 1, 5) : randomInt(random, 1, 9),
    ),
  // Where a negative cycle can be reached, shortest paths do not exist and nobody can be right.
  isFair: (v) =>
    graphOf(v).graph.directed &&
    bellmanFord.run({ graph: graphOf(v) }, silentRecorder).affected.size === 0,
  judge(_, values) {
    const input = { graph: graphOf(values) };
    const wrong = strategies.labelSetting.run(input, silentRecorder).dist;
    const right = bellmanFord.run(input, silentRecorder).dist;
    const name = labelsOf(input.graph.graph);
    const ids = input.graph.graph.vertices.map((v) => v.id);
    const different = ids.filter(
      (id) => (wrong.get(id) ?? Infinity) !== (right.get(id) ?? Infinity),
    );
    if (different.length === 0) return null;
    const { history } = execute(strategies.labelSetting, input);
    for (let step = 0; step < history.length; step++) {
      const at = history.at(step);
      if (at?.op !== "Extract minimum") continue;
      const id = ids.find((v) => name.get(v) === at.vars?.u);
      const d = Number(at.vars?.d);
      const best = id === undefined ? undefined : right.get(id);
      if (best === undefined || d <= best) continue;
      const list = (dist: ReadonlyMap<VertexId, number>) =>
        different.map((v) => `${name.get(v)} ${shownDistance(dist.get(v))}`).join(", ");
      return {
        flawed: `Distances: ${list(wrong)}`,
        reference: `Distances: ${list(right)}`,
        difference: `${plural(different.length, "wrong distance")}, for ${different.map((v) => name.get(v)).join(", ")}`,
        decision: {
          step,
          text: `It makes ${String(at.vars?.u)} final with distance ${d}. A path through a vertex that is not final yet, using a negative edge, costs only ${best}. The distance of a final vertex is never changed again.`,
        },
      };
    }
    return null;
  },
};

const fewestEdges: CounterexampleProblem = {
  id: "fewest-edges",
  title: "BFS on a weighted graph",
  category: "graphs",
  kind: "wrong answer",
  question: "Is the path with the fewest edges also the cheapest one?",
  fields: strategies.fewestEdges.fields,
  strategies: [
    {
      id: "bfs",
      name: "Breadth-first search, weights ignored",
      module: strategies.fewestEdges,
      idea: "BFS finds shortest paths, so it should work here too.",
      assumption:
        "It assumes that all edges cost the same. BFS is right about the number of edges, but one expensive edge can cost more than several cheap ones.",
      conclusion:
        "BFS finds cheapest paths only when all weights are equal. With nonnegative weights, use Dijkstra's algorithm. With weights 0 and 1, 0-1 BFS is enough.",
      time: "O(V + E)",
      space: "O(V)",
    },
  ],
  reference: {
    name: "Dijkstra's algorithm",
    entry: "dijkstra",
    module: dijkstra,
    why: "It expands vertices in order of cost instead of number of edges.",
  },
  examples: [
    {
      values: {
        graph: makeGraph(
          ["A", "B", "C"],
          [
            ["A", "C", 5],
            ["A", "B", 1],
            ["B", "C", 1],
          ],
        ),
      },
    },
  ],
  ...graphParts,
  enumerate: () => smallGraphs([1, 2, 4]),
  random: (random, maxSize) => randomGraph(random, maxSize, () => randomInt(random, 1, 12)),
  judge(_, values) {
    const input = { graph: graphOf(values) };
    const wrong = strategies.fewestEdges.run(input, silentRecorder);
    const { dist, path } = dijkstra.run(input, silentRecorder);
    const best = dist.get(input.graph.target ?? "") ?? Infinity;
    if (wrong.cost <= best || !wrong.path || !path) return null;
    const name = labelsOf(input.graph.graph);
    const mistake = wrong.decisions.find(
      (d) => wrong.path?.includes(d.vertex) && d.cost > (dist.get(d.vertex) ?? Infinity),
    );
    if (!mistake) return null;
    const show = (p: readonly VertexId[], cost: number) =>
      `${p.map((v) => name.get(v)).join(" → ")}, cost ${cost}`;
    return {
      flawed: show(wrong.path, wrong.cost),
      reference: show(path, best),
      difference: `${wrong.cost - best} more expensive than necessary`,
      decision: {
        step: mistake.step,
        text: `It fixes the path to ${name.get(mistake.vertex)} at cost ${mistake.cost}, because this path has the fewest edges. A path with cost ${dist.get(mistake.vertex)} exists, but a discovered vertex is never looked at again.`,
      },
    };
  },
};

// G. Binary search

const unsortedSearch: CounterexampleProblem = {
  id: "unsorted-search",
  title: "Binary search on an unsorted array",
  category: "searching",
  kind: "wrong answer",
  question: "What happens when binary search runs on an array that is not sorted?",
  fields: {
    values: { ...linearSearch.fields.values, default: [5, 1, 4, 2, 3], maxLength: 16 },
    target: { ...linearSearch.fields.target, default: 5 },
  },
  strategies: [
    {
      id: "binary",
      name: "Binary search without its check",
      module: strategies.unsortedBinarySearch,
      idea: "Binary search is faster than looking at every value.",
      assumption:
        "It assumes that everything left of a smaller value is smaller too. That follows only from a sorted array.",
      conclusion:
        "Sort the array first, which pays off for many searches, or use linear search. A lucky hit on an unsorted array proves nothing.",
      time: "O(log n)",
      space: "O(1)",
    },
  ],
  reference: {
    name: "Linear search",
    entry: "linear-search",
    module: linearSearch,
    why: "It looks at every value and needs no order.",
  },
  examples: [{ values: { values: [5, 1, 4, 2, 3], target: 5 } }],
  size: { max: 16, label: "Most values" },
  *enumerate(maxSize) {
    for (let length = 2; length <= Math.min(4, maxSize); length++)
      for (let code = 0; code < length ** length; code++) {
        const values = Array.from(
          { length },
          (_, i) => (Math.floor(code / length ** i) % length) + 1,
        );
        for (let target = 1; target <= length; target++) yield { values, target };
      }
  },
  random(random, maxSize) {
    const values = Array.from({ length: randomInt(random, 2, Math.max(2, maxSize)) }, () =>
      randomInt(random, 0, 50),
    );
    return { values, target: values[randomInt(random, 0, values.length - 1)] ?? 0 };
  },
  measure: (v) => [(v.values as number[]).length, sum(v.values as number[])],
  *shrink(values): Generator<Values> {
    const list = values.values as number[];
    const target = values.target as number;
    for (const next of withoutOne(list)) yield { ...values, values: next };
    // Ranks keep the order of all values and are the smallest numbers that do.
    const ranks = [...new Set([...list, target])].sort((a, b) => a - b);
    yield { values: list.map((x) => ranks.indexOf(x) + 1), target: ranks.indexOf(target) + 1 };
  },
  judge(_, values) {
    const list = values.values as number[];
    const target = values.target as number;
    const right = linearSearch.run({ values: list, target }, silentRecorder);
    const found = strategies.unsortedBinarySearch.run({ values: list, target }, silentRecorder);
    if (right === -1 || found !== -1) return null;
    let [left, end] = [0, list.length - 1];
    // The trace has one step to begin with and then two per round: look and discard.
    for (let round = 0; left <= end; round++) {
      const mid = Math.floor((left + end) / 2);
      const value = list[mid] ?? 0;
      const [from, to] = [left, end];
      if (value < target) left = mid + 1;
      else end = mid - 1;
      if (list.slice(Math.max(left, 0), end + 1).includes(target)) continue;
      const where = list.findIndex((x, i) => x === target && i >= from && i <= to);
      return {
        flawed: "Not found",
        reference: `Found at index ${right}`,
        difference: "A value that is in the array is reported as missing",
        decision: {
          step: 2 * round + 2,
          text: `A[${mid}] = ${value} is ${value < target ? "less" : "greater"} than ${target}, so it discards index ${value < target ? `${from} to ${mid}` : `${mid} to ${to}`}. The target is at index ${where}, inside that part.`,
        },
      };
    }
    return null;
  },
  describe: (v) => `Look for ${String(v.target)} in ${(v.values as number[]).join(", ")}`,
};

// H. Caching

const caching: CounterexampleProblem = {
  id: "caching",
  title: "Cache replacement without knowing the future",
  category: "greedy",
  kind: "wrong answer",
  question: "How close do FIFO and LRU come to the smallest possible number of misses?",
  fields: offlineCaching.fields,
  strategies: [
    {
      id: "fifo",
      name: "First in, first out",
      module: strategies.fifoCaching,
      idea: "What has been in the cache the longest is probably outdated.",
      assumption:
        "It assumes that old items are no longer needed. An item can be old because it is used all the time.",
      conclusion:
        "FIFO is easy to build and ignores all information about use. It can even get worse with a larger cache.",
      time: "O(n · k)",
      space: "O(k)",
    },
    {
      id: "lru",
      name: "Least recently used",
      module: strategies.lruCaching,
      idea: "What was used recently will probably be used again.",
      assumption:
        "It assumes that the near future looks like the recent past. Requests that go round in a circle are the worst case.",
      conclusion:
        "LRU is a good policy for a real cache, which cannot see the future. Farthest in future is a yardstick for it, not a replacement.",
      time: "O(n · k)",
      space: "O(k)",
    },
  ],
  reference: {
    name: "Farthest in future",
    entry: "offline-caching",
    module: offlineCaching,
    why: "It knows all requests and evicts the item that is needed last. No policy has fewer misses.",
  },
  examples: [{ values: { requests: "a b c a b", capacity: 2 } }],
  size: { max: 20, label: "Most requests" },
  *enumerate(maxSize) {
    for (let length = 4; length <= Math.min(7, maxSize); length++)
      for (let code = 0; code < 3 ** length; code++)
        yield {
          requests: Array.from({ length }, (_, i) => "abc"[Math.floor(code / 3 ** i) % 3]).join(
            " ",
          ),
          capacity: 2,
        };
  },
  random(random, maxSize) {
    const capacity = randomInt(random, 2, 4);
    const names = "abcdefgh".slice(0, capacity + randomInt(random, 1, 3));
    return {
      requests: Array.from(
        { length: randomInt(random, 4, Math.max(4, maxSize)) },
        () => names[randomInt(random, 0, names.length - 1)],
      ).join(" "),
      capacity,
    };
  },
  measure: (v) => [
    parseRequests(v.requests as string).length,
    (v.capacity as number) + sum([...(v.requests as string)].map((c) => c.charCodeAt(0))),
  ],
  *shrink(values) {
    const list = parseRequests(values.requests as string);
    for (const next of withoutOne(list)) yield { ...values, requests: next.join(" ") };
    for (const capacity of smaller(values.capacity as number, 1)) yield { ...values, capacity };
    const names = [...new Set(list)];
    yield {
      ...values,
      requests: list.map((r) => "abcdefghijklmnopqrstuvwx"[names.indexOf(r)]).join(" "),
    };
  },
  judge(strategy, values) {
    const flawed = strategy === "fifo" ? strategies.fifoCaching : strategies.lruCaching;
    const input = { requests: values.requests as string, capacity: values.capacity as number };
    const list = parseRequests(input.requests);
    const own = flawed.run(input, silentRecorder);
    const best = offlineCaching.run(input, silentRecorder);
    if (own.misses <= best.misses) return null;
    for (const [k, e] of own.evicted.entries()) {
      // The cache was filled by `capacity` misses before the first eviction.
      const soFar = input.capacity + k + 1;
      const after = [...e.before.filter((x) => x !== e.victim), list[e.now] ?? ""];
      const reachable = soFar + optimum.fewestMisses(list, e.now + 1, after, input.capacity);
      if (reachable <= best.misses) continue;
      const again = list.indexOf(e.victim, e.now + 1);
      return {
        flawed: `${own.misses} misses, ${own.hits} hits`,
        reference: `${best.misses} misses, ${best.hits} hits`,
        difference: `${own.misses - best.misses} more ${own.misses - best.misses === 1 ? "miss" : "misses"} than the minimum`,
        decision: {
          step: e.step,
          text: `At request ${e.now + 1} it evicts ${e.victim}, which ${again === -1 ? "is not needed again" : `is needed again at request ${again + 1}`}. Even with perfect decisions afterwards, at least ${reachable} misses remain, while ${best.misses} are possible.`,
        },
      };
    }
    return null;
  },
  describe: (v) => `Requests ${String(v.requests)}. Capacity ${String(v.capacity)}`,
};

// I. Quick sort

const MIN_PIVOT_SIZE = 16;
const PIVOT_LIMIT: Readonly<Record<string, number>> = { first: 0.7, last: 0.7, median: 0.5 };
const isPivot = (id: string): id is sorts.Pivot => id in PIVOT_LIMIT;
const pairs = (n: number) => (n * (n - 1)) / 2;

const pivots: CounterexampleProblem = {
  id: "pivots",
  title: "Quick sort with a predictable pivot",
  category: "sorting",
  kind: "performance",
  question: "Which inputs make quick sort compare almost every pair of values?",
  fields: {
    values: { ...quickSort.fields.values, default: Array.from({ length: 16 }, (_, i) => i + 1) },
  },
  strategies: (
    [
      [
        "first",
        "First element as pivot",
        "Any element can be the pivot, so the first one will do.",
      ],
      ["last", "Last element as pivot", "Any element can be the pivot, so the last one will do."],
      [
        "median",
        "Median of three as pivot",
        "The median of the first, middle and last value should be near the middle.",
      ],
    ] as const
  ).map(([id, name, idea]) => ({
    id,
    name,
    module: quickSort,
    fixed: { pivot: id },
    idea,
    assumption:
      id === "median"
        ? "It assumes that three values represent the whole range. They can all come from one end of it."
        : "It assumes that a fixed position holds an average value. In sorted or reversed data it holds an extreme.",
    conclusion:
      id === "median"
        ? "Median of three handles sorted data well, but inputs exist that defeat it. A random pivot makes bad splits unlikely for every input, without removing the quadratic worst case."
        : "The sorted result is still correct. Only the time suffers, and nearly sorted data is common in practice. Use a random pivot or median of three.",
    time: "O(n²)",
    space: "O(n)",
  })),
  reference: {
    name: "Merge sort",
    entry: "merge-sort",
    module: mergeSort,
    why: "It always splits in the middle, whatever the values are.",
  },
  examples: [
    {
      strategies: ["first", "last"],
      values: { values: Array.from({ length: 16 }, (_, i) => i + 1) },
    },
    {
      strategies: ["median"],
      values: {
        values: [...generateNumbers(18, { distribution: "median-worst", density: 0, seed: 1 })],
      },
    },
  ],
  size: { max: 24, label: "Most values" },
  *enumerate(maxSize) {
    for (let n = MIN_PIVOT_SIZE; n <= Math.max(MIN_PIVOT_SIZE, Math.min(24, maxSize)); n++) {
      const up = Array.from({ length: n }, (_, i) => i + 1);
      yield { values: up };
      yield { values: [...up].reverse() };
      yield { values: up.map(() => 1) };
      yield {
        values: [...up.filter((x) => x % 2 === 1), ...up.filter((x) => x % 2 === 0).reverse()],
      };
      yield {
        values: [...generateNumbers(n, { distribution: "median-worst", density: 0, seed: 1 })],
      };
    }
  },
  random(random, maxSize) {
    const n = randomInt(random, MIN_PIVOT_SIZE, Math.max(MIN_PIVOT_SIZE, maxSize));
    const values = Array.from({ length: n }, () => randomInt(random, 0, 99));
    // Real data is often partly in order: sort a part of it, in either direction.
    if (random() < 0.3) return { values };
    const from = randomInt(random, 0, Math.floor(n / 3));
    const part = values.slice(from).sort((a, b) => a - b);
    return { values: [...values.slice(0, from), ...(random() < 0.5 ? part : part.reverse())] };
  },
  measure: (v) => [(v.values as number[]).length, sum(v.values as number[])],
  *shrink(values) {
    const list = values.values as number[];
    if (list.length > MIN_PIVOT_SIZE) for (const next of withoutOne(list)) yield { values: next };
    const ranks = [...new Set(list)].sort((a, b) => a - b);
    yield { values: list.map((x) => ranks.indexOf(x) + 1) };
  },
  isFair: (v) => (v.values as number[]).length >= MIN_PIVOT_SIZE,
  judge(strategy, values) {
    if (!isPivot(strategy)) return null;
    const list = values.values as number[];
    const n = list.length;
    const own = createOps();
    sorts.quick(strategy)(Int32Array.from(list), own);
    if (own.comparisons < (PIVOT_LIMIT[strategy] ?? 1) * pairs(n)) return null;
    const merge = createOps();
    sorts.merge(Int32Array.from(list), merge);
    const { history } = execute(quickSort, { values: list, pivot: strategy, seed: 1 });
    for (let step = 0; step < history.length; step++) {
      const at = history.at(step);
      if (at?.op !== "Place pivot") continue;
      const [lo, hi, i] = [Number(at.vars?.lo), Number(at.vars?.hi), Number(at.vars?.i)];
      const [small, large] = [Math.min(i - lo, hi - i), Math.max(i - lo, hi - i)];
      if (small > 1) continue;
      return {
        flawed: `${own.comparisons} comparisons, recursion depth ${own.depth}`,
        reference: `${merge.comparisons} comparisons, recursion depth ${merge.depth}`,
        difference: `${own.comparisons} of ${pairs(n)} possible pairs are compared. Both results are sorted correctly`,
        decision: {
          step,
          text: `The pivot ${String(at.vars?.pivot)} leaves ${plural(small, "value")} on one side and ${large} on the other. A balanced split would halve the work, but this one removes almost nothing, and the same happens again and again.`,
        },
      };
    }
    return null;
  },
  describe: (v) => (v.values as number[]).join(", "),
};

export const PROBLEMS: readonly CounterexampleProblem[] = [
  coins,
  knapsackProblem,
  intervalProblem(false),
  intervalProblem(true),
  negativeEdges,
  fewestEdges,
  unsortedSearch,
  caching,
  pivots,
];
export const getProblem = (id: string) => PROBLEMS.find((p) => p.id === id);
export type { Verdict };
