import { DP_LEGEND, DpTable } from "@/algorithms/shared/dp-table";
import { defineAlgorithm } from "@/engine/execute";
import type { TextField } from "@/types/input";

const textField = (label: string, value: string): TextField => ({
  type: "text",
  label,
  default: value,
  maxLength: 14,
  help: "Up to 14 characters, so the table fits.",
});
const headers = (text: string) => ["∅", ...text];
type Cell = readonly [number, number];

function createTable(title: string, a: readonly string[], b: readonly string[]) {
  const values = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );
  const table = new DpTable({
    title,
    corner: "A \\ B",
    columns: headers(b.join("")),
    rows: headers(a.join("")),
  });
  return {
    table,
    get: (i: number, j: number) => values[i]?.[j] ?? 0,
    put(i: number, j: number, value: number, note: string) {
      const row = values[i];
      if (row) row[j] = value;
      table.set(i, j, value, note);
    },
  };
}

export const longestCommonSubsequence = defineAlgorithm({
  pseudocode: [
    "LCS(A, B)",
    "  DP[i][0] ← 0 and DP[0][j] ← 0",
    "  for i ← 1 to m, for j ← 1 to n",
    "    if A[i] = B[j]",
    "      DP[i][j] ← DP[i − 1][j − 1] + 1",
    "    else",
    "      DP[i][j] ← max(DP[i − 1][j], DP[i][j − 1])",
    "  walk back from DP[m][n]:",
    "    on a match, take the character and go diagonally",
    "    otherwise move to the larger neighbor",
  ],
  legend: DP_LEGEND,
  facts: [
    ["State", "DP[i][j] is the LCS length of the first i characters of A and the first j of B."],
    ["Base cases", "DP[i][0] = DP[0][j] = 0"],
    ["Recurrence", "DP[i][j] = DP[i−1][j−1] + 1 on a match, else max(DP[i−1][j], DP[i][j−1])"],
  ],
  fields: { a: textField("String A", "AGCAT"), b: textField("String B", "GACTA") },
  run(input, recorder) {
    const [a, b] = [[...input.a], [...input.b]];
    const { table, get, put } = createTable("DP[i][j]", a, b);
    for (let i = 0; i <= a.length; i++) put(i, 0, 0, "Nothing is common with an empty string.");
    for (let j = 0; j <= b.length; j++) put(0, j, 0, "Nothing is common with an empty string.");
    recorder.step(() => ({
      op: "Base cases",
      lines: [1, 2],
      text: "An empty string has nothing in common with any string.",
      views: [table.view()],
    }));
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const [x, y] = [a[i - 1] ?? "", b[j - 1] ?? ""];
        const match = x === y;
        const [up, left, diagonal] = [get(i - 1, j), get(i, j - 1), get(i - 1, j - 1)];
        const value = match ? diagonal + 1 : Math.max(up, left);
        const formula = match
          ? `DP[${i}][${j}] = ${diagonal} + 1 = ${value}`
          : `DP[${i}][${j}] = max(${up}, ${left}) = ${value}`;
        put(i, j, value, `${x} ${match ? "=" : "≠"} ${y}: ${formula}`);
        const dependencies = match
          ? [[i - 1, j - 1, "compare"] as const]
          : [[i - 1, j, "compare"] as const, [i, j - 1, "compare"] as const];
        recorder.step(() => ({
          op: match ? "Match" : "No match",
          lines: match ? [3, 4, 5] : [3, 6, 7],
          text: match
            ? `Both strings have ${x} here, so it extends the best result of the two shorter strings.`
            : `${x} and ${y} differ, so at least one of them is left out. The better option is kept.`,
          formula,
          vars: { i, j, "A[i]": x, "B[j]": y },
          views: [table.view([...dependencies, [i, j, "current"]])],
        }));
      }
    }
    const path: Cell[] = [];
    const letters: string[] = [];
    let [i, j] = [a.length, b.length];
    while (i > 0 && j > 0) {
      const [row, column] = [i, j];
      path.push([row, column]);
      const match = a[i - 1] === b[j - 1];
      if (match) {
        letters.unshift(a[i - 1] ?? "");
        i--;
        j--;
      } else if (get(i - 1, j) >= get(i, j - 1)) i--;
      else j--;
      recorder.step(() => ({
        op: match ? "Take character" : "Move",
        lines: match ? [8, 9] : [8, 10],
        text: match
          ? `${a[row - 1]} matches, so it is part of the subsequence.`
          : `Moving ${i < row ? "up" : "left"} keeps the length ${get(row, column)}.`,
        vars: { i: row, j: column, "found so far": letters.join("") || "–" },
        views: [
          table.view([...path.map(([r, c]) => [r, c, "path"] as const), [row, column, "current"]]),
        ],
      }));
    }
    const sequence = letters.join("");
    recorder.step(() => ({
      op: "Finished",
      lines: [8],
      text: "Read from start to end, the matched characters form a longest common subsequence.",
      result: `Length ${letters.length}${sequence ? `: ${sequence}` : ""}`,
      views: [table.view(path.map(([r, c]) => [r, c, "path"] as const))],
    }));
    return sequence;
  },
});

export const editDistance = defineAlgorithm({
  pseudocode: [
    "EDIT-DISTANCE(A, B)",
    "  DP[i][0] ← i; DP[0][j] ← j",
    "  for i ← 1 to m, for j ← 1 to n",
    "    if A[i] = B[j]: DP[i][j] ← DP[i − 1][j − 1]",
    "    else DP[i][j] ← 1 + min(",
    "      DP[i − 1][j],        delete A[i]",
    "      DP[i][j − 1],        insert B[j]",
    "      DP[i − 1][j − 1])    replace A[i] by B[j]",
    "  walk back from DP[m][n] to list the edits",
  ],
  legend: DP_LEGEND,
  facts: [
    [
      "State",
      "DP[i][j] is the fewest edits that turn the first i characters of A into the first j of B.",
    ],
    ["Base cases", "DP[i][0] = i (delete all), DP[0][j] = j (insert all)"],
    ["Recurrence", "DP[i][j] = DP[i−1][j−1] on a match, else 1 + min(delete, insert, replace)"],
  ],
  fields: { a: textField("From (A)", "kitten"), b: textField("To (B)", "sitting") },
  run(input, recorder) {
    const [a, b] = [[...input.a], [...input.b]];
    const { table, get, put } = createTable("DP[i][j]", a, b);
    for (let i = 0; i <= a.length; i++) put(i, 0, i, `Delete all ${i} characters.`);
    for (let j = 1; j <= b.length; j++) put(0, j, j, `Insert all ${j} characters.`);
    recorder.step(() => ({
      op: "Base cases",
      lines: [1, 2],
      text: "Reaching an empty string takes one deletion per character, and starting from one takes one insertion per character.",
      views: [table.view()],
    }));
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const [x, y] = [a[i - 1] ?? "", b[j - 1] ?? ""];
        const [remove, insert, replace] = [get(i - 1, j), get(i, j - 1), get(i - 1, j - 1)];
        const match = x === y;
        const value = match ? replace : 1 + Math.min(remove, insert, replace);
        const formula = match
          ? `DP[${i}][${j}] = DP[${i - 1}][${j - 1}] = ${value}`
          : `DP[${i}][${j}] = 1 + min(${remove}, ${insert}, ${replace}) = ${value}`;
        put(i, j, value, `${x} ${match ? "=" : "≠"} ${y}: ${formula}`);
        const action =
          value === replace + 1
            ? `replacing ${x} by ${y}`
            : value === remove + 1
              ? `deleting ${x}`
              : `inserting ${y}`;
        const dependencies = match
          ? [[i - 1, j - 1, "compare"] as const]
          : ([
              [i - 1, j, "compare"],
              [i, j - 1, "compare"],
              [i - 1, j - 1, "compare"],
            ] as const);
        recorder.step(() => ({
          op: match ? "Match" : "Edit",
          lines: match ? [3, 4] : [3, 5, 6, 7, 8],
          text: match
            ? `Both characters are ${x}, so no edit is needed here.`
            : `${x} and ${y} differ. The cheapest choice is ${action}.`,
          formula,
          vars: { i, j, "A[i]": x, "B[j]": y },
          views: [table.view([...dependencies, [i, j, "current"]])],
        }));
      }
    }
    const path: Cell[] = [[a.length, b.length]];
    const edits: { kind: "keep" | "replace" | "delete" | "insert"; text: string }[] = [];
    let [i, j] = [a.length, b.length];
    while (i > 0 || j > 0) {
      const [x, y] = [a[i - 1] ?? "", b[j - 1] ?? ""];
      if (i > 0 && j > 0 && x === y) {
        edits.unshift({ kind: "keep", text: `keep ${x}` });
        i--;
        j--;
      } else if (i > 0 && j > 0 && get(i, j) === get(i - 1, j - 1) + 1) {
        edits.unshift({ kind: "replace", text: `replace ${x} by ${y}` });
        i--;
        j--;
      } else if (i > 0 && get(i, j) === get(i - 1, j) + 1) {
        edits.unshift({ kind: "delete", text: `delete ${x}` });
        i--;
      } else {
        edits.unshift({ kind: "insert", text: `insert ${y}` });
        j--;
      }
      path.push([i, j]);
    }
    const distance = get(a.length, b.length);
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: "Walking back shows one cheapest way to transform A into B, from left to right.",
      result: `Edit distance ${distance}`,
      views: [
        table.view(path.map(([r, c]) => [r, c, "path"] as const)),
        {
          kind: "sequence",
          title: "Edits",
          items: edits.map(({ kind, text }, n) => ({
            id: String(n),
            label: text,
            tone: kind === "keep" ? "idle" : "path",
          })),
        },
      ],
    }));
    return { distance, edits };
  },
});
