import { arrayField } from "@/algorithms/shared/array-trace";
import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import { defineAlgorithm } from "@/engine/execute";

export const climbingStairs = defineAlgorithm({
  pseudocode: [
    "CLIMB(n)",
    "  ways[0] ← 1; ways[1] ← 1",
    "  for i ← 2 to n",
    "    ways[i] ← ways[i − 1] + ways[i − 2]",
    "  return ways[n]",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "ways[i] is the number of ways to stand on step i."],
    ["Base cases", "ways[0] = 1 (do nothing), ways[1] = 1"],
    ["Recurrence", "ways[i] = ways[i − 1] + ways[i − 2]"],
  ],
  fields: { n: { type: "int", label: "Stairs", default: 8, min: 0, max: 30 } },
  run({ n }, recorder) {
    const table = new DpTable({
      title: "Ways to reach each step",
      corner: "Step",
      columns: Array.from({ length: n + 1 }, (_, i) => i),
      rows: ["Ways"],
    });
    const ways = [1, 1].slice(0, n + 1);
    ways.forEach((w, i) =>
      table.set(
        0,
        i,
        w,
        i === 0
          ? "There is one way to stay at the bottom: do nothing."
          : "Step 1 is reached by a single step.",
      ),
    );
    recorder.step(() => ({
      op: "Base cases",
      lines: [1, 2],
      text: "There is one way to be at the bottom and one way to reach the first step.",
      views: [table.view()],
    }));
    for (let i = 2; i <= n; i++) {
      const [one, two] = [ways[i - 1] ?? 0, ways[i - 2] ?? 0];
      ways[i] = one + two;
      const formula = `ways[${i}] = ways[${i - 1}] + ways[${i - 2}] = ${one} + ${two} = ${one + two}`;
      table.set(0, i, one + two, formula);
      recorder.step(() => ({
        op: "Compute",
        lines: [3, 4],
        text: `The last move onto step ${i} is either one stair from step ${i - 1} or two stairs from step ${i - 2}.`,
        formula,
        vars: { i },
        views: [
          table.view([
            [0, i, "current"],
            [0, i - 1, "compare"],
            [0, i - 2, "compare"],
          ]),
        ],
      }));
    }
    const total = ways[n] ?? 0;
    recorder.step(() => ({
      op: "Finished",
      lines: [5],
      text: "Every way ends with exactly one of the two last moves, so none is missed or counted twice.",
      result: `${total} ${total === 1 ? "way" : "ways"} to climb ${n} stairs`,
      views: [table.view([[0, n, "path"]])],
    }));
    return total;
  },
});

export const houseRobber = defineAlgorithm({
  pseudocode: [
    "ROB(value[1..n])",
    "  best[0] ← 0",
    "  for i ← 1 to n",
    "    skip ← best[i − 1]",
    "    take ← value[i] + best[i − 2]   (0 if i = 1)",
    "    best[i] ← max(skip, take)",
    "  walk back from n: if best[i] = best[i − 1],",
    "    skip house i; otherwise take it and jump to i − 2",
  ],
  legend: [...DP_LEGEND.slice(0, 2), ["path", "Selected"]],
  facts: [
    ["State", "best[i] is the largest total using houses 1 to i."],
    ["Base case", "best[0] = 0"],
    ["Recurrence", "best[i] = max(best[i − 1], value[i] + best[i − 2])"],
  ],
  fields: {
    values: arrayField([6, 7, 1, 30, 8, 2, 4], {
      label: "Values",
      min: 0,
      maxLength: 16,
      help: "Up to 16 nonnegative amounts.",
    }),
  },
  run({ values }, recorder) {
    const n = values.length;
    const table = new DpTable({
      title: "Best totals",
      corner: "House",
      columns: Array.from({ length: n + 1 }, (_, i) => i),
      given: [{ label: "Value", values: ["", ...values] }],
      rows: ["Best"],
    });
    const best = [0];
    table.set(0, 0, 0, "With no houses, the total is 0.");
    recorder.step(() => ({
      op: "Base case",
      lines: [1, 2],
      text: "With no houses to choose from, the best total is 0.",
      views: [table.view()],
    }));
    for (let i = 1; i <= n; i++) {
      const value = values[i - 1] ?? 0;
      const skip = best[i - 1] ?? 0;
      const before = best[i - 2] ?? 0;
      const take = value + before;
      best[i] = Math.max(skip, take);
      const formula = `best[${i}] = max(${skip}, ${value} + ${before}) = ${best[i]}`;
      table.set(0, i, best[i] ?? 0, `${formula} — ${take > skip ? "take" : "skip"} house ${i}`);
      recorder.step(() => ({
        op: take > skip ? "Take" : "Skip",
        lines: [3, 4, 5, 6],
        text:
          take > skip
            ? `Taking house ${i} rules out house ${i - 1} but gives ${take}, which beats ${skip}.`
            : `Taking house ${i} would give ${take}, which does not beat the ${skip} already possible without it.`,
        formula,
        vars: { i, skip, take },
        views: [
          table.view([
            [0, i, "current"],
            [0, i - 1, "compare"],
            ...(i > 1 ? [[0, i - 2, "compare"] as const] : []),
          ]),
        ],
      }));
    }
    const chosen: number[] = [];
    for (let i = n; i > 0;) {
      const take = best[i] !== best[i - 1];
      const at = i;
      if (take) chosen.unshift(i);
      i -= take ? 2 : 1;
      recorder.step(() => ({
        op: take ? "Select" : "Pass",
        lines: [7, 8],
        text: take
          ? `best[${at}] differs from best[${at - 1}], so house ${at} must be part of the solution.`
          : `best[${at}] equals best[${at - 1}], so house ${at} is not needed.`,
        vars: { i: at },
        views: [table.view([[0, at, "current"], ...chosen.map((h) => [0, h, "path"] as const)])],
      }));
    }
    recorder.step(() => ({
      op: "Finished",
      lines: [6],
      text: "No two selected houses are neighbors, and no other choice gives more.",
      result: `Total ${best[n]} from ${chosen.length > 0 ? `houses ${chosen.join(", ")}` : "no houses"}`,
      views: [table.view(chosen.map((h) => [0, h, "path"] as const))],
    }));
    return { total: best[n] ?? 0, chosen: chosen.map((h) => h - 1) };
  },
});

export const longestIncreasingSubsequence = defineAlgorithm({
  pseudocode: [
    "LIS(A)",
    "  for i ← 0 to n − 1",
    "    len[i] ← 1; prev[i] ← none",
    "    for j ← 0 to i − 1",
    "      if A[j] < A[i] and len[j] + 1 > len[i]",
    "        len[i] ← len[j] + 1; prev[i] ← j",
    "  start at the largest len and follow prev",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "len[i] is the length of the longest increasing subsequence that ends at index i."],
    ["Base case", "len[i] = 1, the element alone"],
    ["Recurrence", "len[i] = 1 + max(len[j]) over all j < i with A[j] < A[i]"],
  ],
  fields: {
    values: arrayField([10, 9, 2, 5, 3, 7, 101, 18], {
      max: 999,
      maxLength: 16,
      help: "Up to 16 values.",
    }),
  },
  run({ values }, recorder) {
    const table = new DpTable({
      title: "Lengths and predecessors",
      corner: "Index",
      columns: values.map((_, i) => i),
      given: [{ label: "A", values }],
      rows: ["len", "prev"],
    });
    const len: number[] = [];
    const previous: number[] = [];
    for (const [i, value] of values.entries()) {
      len[i] = 1;
      previous[i] = -1;
      table.set(0, i, 1, `len[${i}] = 1: ${value} alone`);
      table.set(1, i, "–", "No predecessor");
      recorder.step(() => ({
        op: "Start",
        lines: [2, 3],
        text: `On its own, ${value} is an increasing subsequence of length 1.`,
        vars: { i },
        views: [table.view([[0, i, "current"]])],
      }));
      for (let j = 0; j < i; j++) {
        const other = values[j] ?? 0;
        const candidate = (len[j] ?? 0) + 1;
        const fits = other < value;
        const improves = fits && candidate > (len[i] ?? 0);
        const formula = fits
          ? `len[${j}] + 1 = ${candidate} ${improves ? ">" : "≤"} ${len[i]}`
          : `${other} ≥ ${value}`;
        if (improves) {
          len[i] = candidate;
          previous[i] = j;
          table.set(0, i, candidate, `len[${i}] = len[${j}] + 1 = ${candidate}`);
          table.set(1, i, j, `Best predecessor: index ${j}, value ${other}`);
        }
        recorder.step(() => ({
          op: improves ? "Extend" : "Reject",
          lines: improves ? [4, 5, 6] : [4, 5],
          text: improves
            ? `${value} can follow ${other}, giving a longer subsequence of length ${candidate}.`
            : fits
              ? `${value} can follow ${other}, but that is no longer than what is already known.`
              : `${value} cannot follow ${other}, which is not smaller.`,
          formula,
          vars: { i, j },
          views: [
            table.view([
              [0, i, "current"],
              [0, j, "compare"],
            ]),
          ],
        }));
      }
    }
    const indices: number[] = [];
    let at = len.indexOf(Math.max(0, ...len));
    while (at >= 0) {
      indices.unshift(at);
      at = previous[at] ?? -1;
    }
    const sequence = indices.map((i) => values[i] ?? 0);
    recorder.step(() => ({
      op: "Finished",
      lines: [7],
      text:
        values.length === 0
          ? "An empty array has an empty subsequence."
          : "Following the predecessors back from the largest length gives one longest subsequence. Others may be equally long.",
      result: `Length ${indices.length}${indices.length > 0 ? `: ${sequence.join(", ")}` : ""}`,
      views: [
        table.view(
          indices.flatMap(
            (i) =>
              [
                [0, i, "path"],
                [1, i, "path"],
              ] as const,
          ),
        ),
      ],
    }));
    return { length: indices.length, indices };
  },
});

export const coinChange = defineAlgorithm({
  pseudocode: [
    "COIN-CHANGE(coins, amount)",
    "  dp[0] ← 0",
    "  for a ← 1 to amount",
    "    dp[a] ← ∞",
    "    for each coin c ≤ a",
    "      if dp[a − c] + 1 < dp[a]",
    "        dp[a] ← dp[a − c] + 1; last[a] ← c",
    "  if dp[amount] = ∞: impossible",
    "  otherwise follow last back to 0",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "dp[a] is the fewest coins that add up to a."],
    ["Base case", "dp[0] = 0"],
    ["Recurrence", "dp[a] = 1 + min(dp[a − c]) over all coins c ≤ a"],
  ],
  fields: {
    coins: arrayField([1, 3, 4], {
      label: "Coins",
      min: 1,
      minLength: 1,
      maxLength: 6,
      help: "Up to 6 denominations.",
    }),
    amount: { type: "int", label: "Amount", default: 10, min: 0, max: 40 },
  },
  run({ coins, amount }, recorder) {
    const kinds = [...new Set(coins)].sort((a, b) => a - b);
    const show = (n: number | undefined) => (n === undefined || n === Infinity ? "∞" : String(n));
    const table = new DpTable({
      title: "Fewest coins",
      corner: "Amount",
      columns: Array.from({ length: amount + 1 }, (_, i) => i),
      rows: ["dp", "last"],
    });
    const dp = [0];
    const last: number[] = [];
    table.set(0, 0, 0, "Amount 0 needs no coins.");
    recorder.step(() => ({
      op: "Base case",
      lines: [1, 2],
      text: "Amount 0 needs no coins.",
      views: [table.view()],
    }));
    for (let a = 1; a <= amount; a++) {
      dp[a] = Infinity;
      const candidates = kinds.filter((c) => c <= a);
      for (const c of candidates) {
        const count = (dp[a - c] ?? Infinity) + 1;
        if (count < (dp[a] ?? Infinity)) {
          dp[a] = count;
          last[a] = c;
        }
      }
      const terms = candidates.map((c) => show(dp[a - c]));
      const formula =
        candidates.length > 0
          ? `dp[${a}] = 1 + min(${terms.join(", ")}) = ${show(dp[a])}`
          : `dp[${a}] = ∞`;
      table.set(0, a, show(dp[a]), formula);
      if (last[a]) table.set(1, a, last[a] ?? 0, `The last coin for ${a} is ${last[a]}.`);
      recorder.step(() => ({
        op: "Compute",
        lines: [3, 4, 5, 6, 7],
        text: last[a]
          ? `Trying ${candidates.join(", ")} as the last coin: ${last[a]} is best and leaves amount ${a - (last[a] ?? 0)}.`
          : `No coin leads to a reachable amount, so ${a} cannot be paid.`,
        formula,
        vars: { a },
        views: [
          table.view([[0, a, "current"], ...candidates.map((c) => [0, a - c, "compare"] as const)]),
        ],
      }));
    }
    if (dp[amount] === Infinity) {
      recorder.step(() => ({
        op: "Finished",
        lines: [8],
        text: `No combination of these coins adds up to ${amount}.`,
        result: "Impossible",
        views: [table.view([[0, amount, "bad"]])],
      }));
      return null;
    }
    const used: number[] = [];
    const visited = [amount];
    for (let a = amount; a > 0; a -= last[a] ?? a) {
      used.push(last[a] ?? 0);
      visited.push(a - (last[a] ?? a));
    }
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: "Following the last coin of each amount back to 0 gives the coins used.",
      result:
        used.length === 0
          ? "0 coins"
          : `${used.length} ${used.length === 1 ? "coin" : "coins"}: ${used.join(" + ")} = ${amount}`,
      views: [table.view(visited.map((a) => [0, a, "path"] as const))],
    }));
    return used;
  },
});
