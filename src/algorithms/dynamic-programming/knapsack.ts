import { arrayField } from "@/algorithms/shared/array-trace";
import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import { defineAlgorithm } from "@/engine/execute";

export const knapsack = defineAlgorithm({
  pseudocode: [
    "KNAPSACK(weight, value, W)",
    "  DP[0][w] ← 0 for every capacity w",
    "  for i ← 1 to n, for w ← 0 to W",
    "    DP[i][w] ← DP[i − 1][w]",
    "    if weight[i − 1] ≤ w",
    "      take ← value[i − 1] + DP[i − 1][w − weight[i − 1]]",
    "      DP[i][w] ← max(DP[i][w], take)",
    "  walk back from DP[n][W]: item i was taken",
    "    exactly when DP[i][w] ≠ DP[i − 1][w]",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "DP[i][w] is the largest value using the first i items within capacity w."],
    ["Base case", "DP[0][w] = 0"],
    ["Recurrence", "DP[i][w] = max(DP[i−1][w], value[i−1] + DP[i−1][w−weight[i−1]])"],
  ],
  fields: {
    items: {
      type: "rows",
      label: "Items",
      rowName: "Item",
      maxLength: 8,
      columns: [
        { key: "weight", label: "Weight", min: 1, max: 20 },
        { key: "value", label: "Value", min: 0, max: 99 },
      ],
      default: [
        { weight: 1, value: 1 },
        { weight: 3, value: 4 },
        { weight: 4, value: 5 },
        { weight: 5, value: 7 },
      ],
    },
    capacity: { type: "int", label: "Capacity", default: 7, min: 0, max: 20 },
  },
  run({ items, capacity }, recorder) {
    const at = (i: number) => ({
      weight: items[i - 1]?.weight ?? 0,
      value: items[i - 1]?.value ?? 0,
    });
    const table = new DpTable({
      title: "DP[i][w]",
      corner: "Item \\ capacity",
      columns: Array.from({ length: capacity + 1 }, (_, w) => w),
      rows: ["0 (none)", ...items.map((item, i) => `${i + 1} (w ${item.weight}, v ${item.value})`)],
    });
    const dp = Array.from({ length: items.length + 1 }, () =>
      Array.from({ length: capacity + 1 }, () => 0),
    );
    const get = (i: number, w: number) => dp[i]?.[w] ?? 0;
    for (let w = 0; w <= capacity; w++) table.set(0, w, 0, "Without items the value is 0.");
    recorder.step(() => ({
      op: "Base case",
      lines: [1, 2],
      text: "With no items to choose from, every capacity is worth 0.",
      views: [table.view()],
    }));

    for (let i = 1; i <= items.length; i++) {
      const { weight, value } = at(i);
      for (let w = 0; w <= capacity; w++) {
        const skip = get(i - 1, w);
        const fits = weight <= w;
        const rest = fits ? get(i - 1, w - weight) : 0;
        const best = fits ? Math.max(skip, value + rest) : skip;
        const row = dp[i];
        if (row) row[w] = best;
        const formula = fits
          ? `DP[${i}][${w}] = max(${skip}, ${value} + ${rest}) = ${best}`
          : `DP[${i}][${w}] = DP[${i - 1}][${w}] = ${skip}`;
        table.set(i, w, best, `${formula}${fits ? "" : ` (weight ${weight} > ${w})`}`);
        recorder.step(() => ({
          op: !fits ? "Does not fit" : value + rest > skip ? "Include" : "Exclude",
          lines: fits ? [3, 4, 5, 6, 7] : [3, 4, 5],
          text: !fits
            ? `Item ${i} weighs ${weight}, more than the capacity ${w}, so the value above is copied.`
            : value + rest > skip
              ? `Including item ${i} leaves capacity ${w - weight} and gives ${value + rest}, which beats ${skip} without it.`
              : `Including item ${i} would give ${value + rest}, which does not beat ${skip} without it.`,
          formula,
          vars: { i, w, "weight[i−1]": weight, "value[i−1]": value },
          views: [
            table.view([
              [i - 1, w, "compare"],
              ...(fits ? [[i - 1, w - weight, "compare"] as const] : []),
              [i, w, "current"],
            ]),
          ],
        }));
      }
    }

    const chosen: number[] = [];
    const path: (readonly [number, number, "path"])[] = [];
    for (let i = items.length, w = capacity; i > 0; i--) {
      const taken = get(i, w) !== get(i - 1, w);
      const [row, column] = [i, w];
      path.push([row, column, "path"]);
      if (taken) {
        chosen.unshift(i - 1);
        w -= at(i).weight;
      }
      recorder.step(() => ({
        op: taken ? "Item taken" : "Item skipped",
        lines: [8, 9],
        text: taken
          ? `${get(row, column)} differs from the ${get(row - 1, column)} above, so item ${row} was taken. Capacity ${column - at(row).weight} remains.`
          : `The value above is the same, so item ${row} is not needed.`,
        vars: { i: row, w: column },
        views: [table.view([...path, [row, column, "current"]])],
      }));
    }
    const weight = chosen.reduce((sum, i) => sum + (items[i]?.weight ?? 0), 0);
    const total = get(items.length, capacity);
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: `The chosen items weigh ${weight} of at most ${capacity}.`,
      result: `Value ${total}: ${chosen.length > 0 ? `items ${chosen.map((i) => i + 1).join(", ")}` : "no items"}, weight ${weight}`,
      views: [table.view(path)],
    }));
    return { total, chosen };
  },
});

export const subsetSum = defineAlgorithm({
  pseudocode: [
    "SUBSET-SUM(A, target)",
    "  DP[0][0] ← true; DP[0][s] ← false for s > 0",
    "  for i ← 1 to n, for s ← 0 to target",
    "    DP[i][s] ← DP[i − 1][s]",
    "    if A[i − 1] ≤ s and DP[i − 1][s − A[i − 1]]",
    "      DP[i][s] ← true",
    "  if DP[n][target]: walk back to find a subset",
    "  otherwise: no subset exists",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "DP[i][s] says whether some of the first i numbers add up to s."],
    ["Base cases", "DP[0][0] = T, DP[0][s] = F for s > 0"],
    ["Recurrence", "DP[i][s] = DP[i−1][s] or DP[i−1][s − A[i−1]]"],
  ],
  fields: {
    values: arrayField([3, 34, 4, 12, 5, 2], {
      label: "Numbers",
      min: 0,
      max: 50,
      maxLength: 8,
      help: "Up to 8 nonnegative integers.",
    }),
    target: { type: "int", label: "Target", default: 9, min: 0, max: 30 },
  },
  run({ values, target }, recorder) {
    const show = (b: boolean) => (b ? "T" : "F");
    const table = new DpTable({
      title: "DP[i][s]",
      corner: "Number \\ sum",
      columns: Array.from({ length: target + 1 }, (_, s) => s),
      rows: ["0 (none)", ...values.map((v, i) => `${i + 1} (${v})`)],
    });
    const dp = Array.from({ length: values.length + 1 }, () =>
      Array.from({ length: target + 1 }, () => false),
    );
    const get = (i: number, s: number) => dp[i]?.[s] ?? false;
    const put = (i: number, s: number, value: boolean, note: string) => {
      const row = dp[i];
      if (row) row[s] = value;
      table.set(i, s, show(value), note);
    };
    for (let s = 0; s <= target; s++)
      put(
        0,
        s,
        s === 0,
        s === 0 ? "The empty subset adds up to 0." : "No numbers cannot add up to more than 0.",
      );
    recorder.step(() => ({
      op: "Base cases",
      lines: [1, 2],
      text: "Using no numbers, only the sum 0 is possible.",
      views: [table.view()],
    }));
    for (let i = 1; i <= values.length; i++) {
      const value = values[i - 1] ?? 0;
      for (let s = 0; s <= target; s++) {
        const without = get(i - 1, s);
        const fits = value <= s;
        const using = fits && get(i - 1, s - value);
        const formula = fits
          ? `DP[${i}][${s}] = ${show(without)} or DP[${i - 1}][${s - value}] = ${show(without)} or ${show(using)} = ${show(without || using)}`
          : `DP[${i}][${s}] = DP[${i - 1}][${s}] = ${show(without)}`;
        put(i, s, without || using, formula);
        recorder.step(() => ({
          op: without || using ? "Reachable" : "Not reachable",
          lines: using ? [3, 4, 5, 6] : [3, 4, 5],
          text: without
            ? `Sum ${s} was already possible without ${value}.`
            : using
              ? `Adding ${value} to a subset with sum ${s - value} gives ${s}.`
              : fits
                ? `Neither ${s} nor ${s - value} was possible before, so ${s} still is not.`
                : `${value} is larger than ${s}, so it cannot be used.`,
          formula,
          vars: { i, s, "A[i−1]": value },
          views: [
            table.view([
              [i - 1, s, "compare"],
              ...(fits ? [[i - 1, s - value, "compare"] as const] : []),
              [i, s, "current"],
            ]),
          ],
        }));
      }
    }
    if (!get(values.length, target)) {
      recorder.step(() => ({
        op: "Finished",
        lines: [8],
        text: `The last cell is F: no subset adds up to ${target}.`,
        result: "No subset exists",
        views: [table.view([[values.length, target, "bad"]])],
      }));
      return null;
    }
    const chosen: number[] = [];
    const path: (readonly [number, number, "path"])[] = [];
    for (let i = values.length, s = target; i > 0; i--) {
      path.push([i, s, "path"]);
      if (!get(i - 1, s)) {
        chosen.unshift(i - 1);
        s -= values[i - 1] ?? 0;
      }
    }
    const numbers = chosen.map((i) => values[i] ?? 0);
    recorder.step(() => ({
      op: "Finished",
      lines: [7],
      text: "Walking up from the last cell, a number is used whenever the cell above is F.",
      result: `${numbers.length > 0 ? numbers.join(" + ") : "Empty subset"} = ${target}`,
      views: [table.view(path)],
    }));
    return chosen;
  },
});
