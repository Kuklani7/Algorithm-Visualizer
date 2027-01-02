import { textField } from "@/algorithms/shared/alignment";
import { arrayField } from "@/algorithms/shared/array-trace";
import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import { defineAlgorithm } from "@/engine/execute";

/** A square array that reads 0 outside its filled part. */
function createSquare(n: number) {
  const cells = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  return {
    get: (i: number, j: number) => cells[i]?.[j] ?? 0,
    set: (i: number, j: number, value: number) => {
      const row = cells[i];
      if (row) row[j] = value;
    },
  };
}

export const matrixChainMultiplication = defineAlgorithm({
  pseudocode: [
    "MATRIX-CHAIN(p)                    matrix Ai is p[i − 1] × p[i]",
    "  DP[i][i] ← 0 for every i",
    "  for len ← 2 to n",
    "    for i ← 1 to n − len + 1; j ← i + len − 1",
    "      DP[i][j] ← ∞",
    "      for k ← i to j − 1",
    "        cost ← DP[i][k] + DP[k + 1][j] + p[i − 1] · p[k] · p[j]",
    "        if cost < DP[i][j]: DP[i][j] ← cost; split[i][j] ← k",
    "  follow split from (1, n) to place the parentheses",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "DP[i][j] is the fewest scalar multiplications that compute Ai · … · Aj."],
    ["Base case", "DP[i][i] = 0, because one matrix needs no multiplication."],
    ["Recurrence", "DP[i][j] = min over k of DP[i][k] + DP[k+1][j] + p[i−1]·p[k]·p[j]"],
  ],
  fields: {
    sizes: arrayField([10, 30, 5, 60, 10], {
      label: "Dimensions p",
      min: 1,
      max: 99,
      minLength: 2,
      maxLength: 8,
      help: "Matrix i has p[i − 1] rows and p[i] columns. 8 dimensions describe 7 matrices.",
    }),
  },
  run({ sizes: p }, recorder) {
    const n = p.length - 1;
    const names = Array.from({ length: n }, (_, i) => `A${i + 1}`);
    const table = new DpTable({
      title: "DP[i][j]",
      corner: "i \\ j",
      columns: names,
      rows: names.map((name, i) => `${name} (${p[i]}×${p[i + 1]})`),
    });
    const dp = createSquare(n + 1);
    const split = createSquare(n + 1);
    for (let i = 1; i <= n; i++) table.set(i - 1, i - 1, 0, "One matrix needs no multiplication.");
    recorder.step(() => ({
      op: "Base cases",
      lines: [1, 2],
      text: "A single matrix costs nothing. Longer products are built from shorter ones.",
      views: [table.view()],
    }));
    for (let length = 2; length <= n; length++)
      for (let i = 1; i + length - 1 <= n; i++) {
        const j = i + length - 1;
        let best = Infinity;
        for (let k = i; k < j; k++) {
          const [a, b, c] = [p[i - 1] ?? 0, p[k] ?? 0, p[j] ?? 0];
          const [left, right] = [dp.get(i, k), dp.get(k + 1, j)];
          const cost = left + right + a * b * c;
          const isBetter = cost < best;
          const before = best;
          if (isBetter) {
            best = cost;
            dp.set(i, j, cost);
            split.set(i, j, k);
            table.set(
              i - 1,
              j - 1,
              cost,
              `Split after A${k}: ${left} + ${right} + ${a}·${b}·${c} = ${cost}`,
            );
          }
          recorder.step(() => ({
            op: isBetter ? "Better split" : "Not better",
            lines: isBetter ? [3, 4, 6, 7, 8] : [3, 4, 6, 7],
            text: `Splitting A${i} … A${j} after A${k} multiplies a ${a} × ${b} by a ${b} × ${c} matrix at the end. That costs ${cost}, ${isBetter ? "the least so far" : `not less than ${before}`}.`,
            formula: `${left} + ${right} + ${a}·${b}·${c} = ${cost}`,
            vars: { len: length, i, j, k },
            views: [
              table.view([
                [i - 1, k - 1, "compare"],
                [k, j - 1, "compare"],
                [i - 1, j - 1, "current"],
              ]),
            ],
          }));
        }
      }
    const used: (readonly [number, number, "path"])[] = [];
    const write = (i: number, j: number): string => {
      if (i === j) return `A${i}`;
      used.push([i - 1, j - 1, "path"]);
      const k = split.get(i, j);
      return `(${write(i, k)} · ${write(k + 1, j)})`;
    };
    const order = write(1, n);
    const cost = dp.get(1, n);
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: "The stored splits say where the last multiplication of each product happens.",
      result: `${cost} multiplications: ${order}`,
      views: [table.view(used)],
    }));
    return { cost, order };
  },
});

export const longestPalindromicSubsequence = defineAlgorithm({
  pseudocode: [
    "LPS(S)",
    "  DP[i][i] ← 1 for every i",
    "  for len ← 2 to n",
    "    for i ← 0 to n − len; j ← i + len − 1",
    "      if S[i] = S[j]",
    "        DP[i][j] ← DP[i + 1][j − 1] + 2",
    "      else",
    "        DP[i][j] ← max(DP[i + 1][j], DP[i][j − 1])",
    "  walk from DP[0][n − 1]:",
    "    on a match, take both characters and go inward",
    "    otherwise move to the larger neighbor",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "DP[i][j] is the length of the longest palindromic subsequence of S[i..j]."],
    ["Base cases", "DP[i][i] = 1, and an empty range counts 0."],
    ["Recurrence", "DP[i][j] = DP[i+1][j−1] + 2 on a match, else max(DP[i+1][j], DP[i][j−1])"],
  ],
  fields: { text: textField("String", "BBABCBCAB", 14) },
  run({ text }, recorder) {
    const s = [...text];
    const n = s.length;
    const table = new DpTable({
      title: "DP[i][j]",
      corner: "i \\ j",
      columns: s.map((c, i) => `${i} ${c}`),
      rows: s.map((c, i) => `${i} ${c}`),
    });
    const dp = createSquare(n);
    for (let i = 0; i < n; i++) {
      dp.set(i, i, 1);
      table.set(i, i, 1, "One character is a palindrome.");
    }
    recorder.step(() => ({
      op: "Base cases",
      lines: [1, 2],
      text:
        n === 0
          ? "The string is empty, so there is nothing to choose."
          : "Every single character is a palindrome of length 1.",
      views: [table.view()],
    }));
    for (let length = 2; length <= n; length++)
      for (let i = 0; i + length <= n; i++) {
        const j = i + length - 1;
        const isMatch = s[i] === s[j];
        const inner = dp.get(i + 1, j - 1);
        const [down, left] = [dp.get(i + 1, j), dp.get(i, j - 1)];
        // For two neighbors, the range inside is empty.
        const value = isMatch ? (length === 2 ? 0 : inner) + 2 : Math.max(down, left);
        const formula = isMatch
          ? `DP[${i}][${j}] = ${value - 2} + 2 = ${value}`
          : `DP[${i}][${j}] = max(${down}, ${left}) = ${value}`;
        dp.set(i, j, value);
        table.set(i, j, value, `${s[i]} ${isMatch ? "=" : "≠"} ${s[j]}: ${formula}`);
        recorder.step(() => ({
          op: isMatch ? "Match" : "No match",
          lines: isMatch ? [3, 4, 5, 6] : [3, 4, 7, 8],
          text: isMatch
            ? `Both ends of S[${i}..${j}] are ${s[i]}, so they can surround the best palindrome in between.`
            : `${s[i]} and ${s[j]} cannot both be ends of a palindrome, so one of them is left out.`,
          formula,
          vars: { len: length, i, j },
          views: [
            table.view([
              ...(isMatch
                ? length > 2
                  ? [[i + 1, j - 1, "compare"] as const]
                  : []
                : [[i + 1, j, "compare"] as const, [i, j - 1, "compare"] as const]),
              [i, j, "current"],
            ]),
          ],
        }));
      }
    const path: (readonly [number, number, "path"])[] = [];
    const ends: string[] = [];
    let middle = "";
    for (let i = 0, j = n - 1; i <= j;) {
      path.push([i, j, "path"]);
      const [row, column] = [i, j];
      const isMatch = s[i] === s[j];
      if (i === j) {
        middle = s[i] ?? "";
        i++;
      } else if (isMatch) {
        ends.push(s[i] ?? "");
        i++;
        j--;
      } else if (dp.get(i + 1, j) >= dp.get(i, j - 1)) i++;
      else j--;
      recorder.step(() => ({
        op: isMatch ? "Take characters" : "Move",
        lines: isMatch ? [9, 10] : [9, 11],
        text:
          row === column
            ? `${s[row]} is left in the middle.`
            : isMatch
              ? `${s[row]} is at both ends, so both are taken.`
              : `Leaving out ${i > row ? s[row] : s[column]} keeps the length ${dp.get(row, column)}.`,
        vars: { i: row, j: column },
        views: [table.view([...path, [row, column, "current"]])],
      }));
    }
    const palindrome = ends.join("") + middle + ends.reverse().join("");
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: "The taken characters, read from outside to inside and back, form a longest palindrome.",
      result: `Length ${palindrome.length}${palindrome ? `: ${palindrome}` : ""}`,
      views: [table.view(path)],
    }));
    return palindrome;
  },
});
