import {
  alignment,
  describeMatches,
  matched,
  matchList,
  patternIssue,
  STRING_LEGEND,
  textField,
} from "@/algorithms/shared/alignment";
import { defineAlgorithm } from "@/engine/execute";
import type { TableView, Tone } from "@/types/view";

const TEXT_LIMIT = 28;
const PATTERN_LIMIT = 10;
const fields = (text: string, pattern: string) => ({
  text: textField("Text", text, TEXT_LIMIT),
  pattern: textField("Pattern", pattern, PATTERN_LIMIT),
});

export const naiveStringMatching = defineAlgorithm({
  pseudocode: [
    "NAIVE-MATCH(T, P)",
    "  for s ← 0 to n − m",
    "    j ← 0",
    "    while j < m and T[s + j] = P[j]: j ← j + 1",
    "    if j = m: report a match at s",
  ],
  legend: STRING_LEGEND,
  facts: [["Shift", "s is the index in the text below which the pattern starts."]],
  fields: fields("ABABABCABABC", "ABABC"),
  check: patternIssue,
  run({ text, pattern }, recorder) {
    const found: number[] = [];
    const [n, m] = [text.length, pattern.length];
    let comparisons = 0;
    for (let s = 0; s <= n - m; s++) {
      recorder.step(() => ({
        op: "Align",
        lines: [2, 3],
        text: `Place the pattern at index ${s} and compare from its first character again.`,
        vars: { s, j: 0 },
        counters: { comparisons },
        views: [alignment(text, pattern, s), matchList(found)],
      }));
      let j = 0;
      while (j < m) {
        comparisons++;
        const isEqual = text[s + j] === pattern[j];
        const at = j;
        recorder.step(() => ({
          op: isEqual ? "Match" : "Mismatch",
          lines: [4],
          text: isEqual
            ? `T[${s + at}] and P[${at}] are both ${pattern[at]}.`
            : `T[${s + at}] is ${text[s + at]}, but P[${at}] is ${pattern[at]}. ${s < n - m ? "The pattern moves one place, and everything learned here is forgotten." : "This was the last position."}`,
          vars: { s, j: at },
          counters: { comparisons },
          views: [
            alignment(text, pattern, s, { ...matched(at), [at]: isEqual ? "current" : "bad" }),
            matchList(found),
          ],
        }));
        if (!isEqual) break;
        j++;
      }
      if (j === m) {
        found.push(s);
        recorder.step(() => ({
          op: "Found",
          lines: [5],
          text: `All ${m} characters are equal, so the pattern occurs at index ${s}.`,
          vars: { s, j },
          counters: { comparisons },
          views: [alignment(text, pattern, s, matched(m)), matchList(found)],
        }));
      }
    }
    recorder.step(() => ({
      op: "Finished",
      lines: [2],
      text: `Every position was tried, with ${comparisons} character comparisons.`,
      result: describeMatches(found),
      counters: { comparisons },
      views: [alignment(text, pattern, n - m), matchList(found)],
    }));
    return found;
  },
});

/** A row of numbers below the characters they belong to. */
function prefixTable(
  title: string,
  name: string,
  characters: string,
  values: readonly (number | null)[],
  marks: Readonly<Record<number, Tone>> = {},
  slot: "stage" | "panel" = "panel",
): TableView {
  return {
    kind: "table",
    title,
    slot,
    corner: "Index",
    columns: [...characters].map((_, i) => String(i)),
    rows: [
      {
        label: "Character",
        cells: [...characters].map((c, i) => ({
          value: c === " " ? "␣" : c,
          tone: marks[i] ?? "idle",
        })),
      },
      {
        label: name,
        cells: [...characters].map((_, i) => {
          const value = values[i];
          return { value: value === null || value === undefined ? null : String(value) };
        }),
      },
    ],
  };
}

export const knuthMorrisPratt = defineAlgorithm({
  pseudocode: [
    "PREFIX-FUNCTION(P)",
    "  π[0] ← 0; k ← 0",
    "  for i ← 1 to m − 1",
    "    while k > 0 and P[k] ≠ P[i]: k ← π[k − 1]",
    "    if P[k] = P[i]: k ← k + 1",
    "    π[i] ← k",
    "KMP(T, P)",
    "  j ← 0",
    "  for i ← 0 to n − 1",
    "    while j > 0 and P[j] ≠ T[i]: j ← π[j − 1]",
    "    if P[j] = T[i]: j ← j + 1",
    "    if j = m: report a match at i − m + 1; j ← π[j − 1]",
  ],
  legend: STRING_LEGEND,
  facts: [
    [
      "Prefix function",
      "π[i] is the length of the longest proper prefix of P that is also a suffix of P[0..i].",
    ],
    [
      "Text pointer",
      "i never moves back, so no character of the text is read from the start again.",
    ],
  ],
  fields: fields("ABABABCABABC", "ABABC"),
  check: patternIssue,
  run({ text, pattern }, recorder) {
    const [n, m] = [text.length, pattern.length];
    const pi: number[] = [0];
    const found: number[] = [];
    let comparisons = 0;
    const counters = () => ({ comparisons });
    const table = (marks: Readonly<Record<number, Tone>> = {}, slot?: "stage") =>
      prefixTable("Prefix function", "π", pattern, pi, marks, slot);
    recorder.step(() => ({
      op: "Initialize",
      lines: [1, 2],
      text: "First the pattern is compared with itself. A single character has no proper prefix, so π[0] is 0.",
      vars: { k: 0 },
      counters: counters(),
      views: [table({ 0: "done" }, "stage")],
    }));
    for (let i = 1, k = 0; i < m; i++) {
      for (;;) {
        comparisons++;
        const isEqual = pattern[k] === pattern[i];
        const at = k;
        const next = isEqual ? k + 1 : k > 0 ? (pi[k - 1] ?? 0) : 0;
        if (isEqual || k === 0) pi[i] = next;
        recorder.step(() => ({
          op: isEqual ? "Extend prefix" : at > 0 ? "Shorter prefix" : "No prefix",
          lines: isEqual ? [3, 5, 6] : at > 0 ? [3, 4] : [3, 6],
          text: isEqual
            ? `P[${at}] and P[${i}] are both ${pattern[i]}, so a prefix of length ${next} ends at index ${i}.`
            : at > 0
              ? `P[${at}] is ${pattern[at]} and P[${i}] is ${pattern[i]}. The next shorter prefix to try has length π[${at - 1}] = ${next}.`
              : `P[0] is ${pattern[0]} and P[${i}] is ${pattern[i]}, so no prefix ends here and π[${i}] is 0.`,
          vars: { i, k: at },
          counters: counters(),
          views: [
            table({ [at]: isEqual ? "current" : "bad", [i]: isEqual ? "current" : "bad" }, "stage"),
          ],
        }));
        k = next;
        if (isEqual || at === 0) break;
      }
    }
    recorder.step(() => ({
      op: "Start search",
      lines: [7, 8],
      text: "The prefix function is complete. Now the text is read from left to right.",
      vars: { j: 0 },
      counters: counters(),
      views: [alignment(text, pattern, 0), table(), matchList(found)],
    }));
    for (let i = 0, j = 0; i < n; i++) {
      for (;;) {
        comparisons++;
        const isEqual = pattern[j] === text[i];
        const at = j;
        const next = isEqual ? j + 1 : j > 0 ? (pi[j - 1] ?? 0) : 0;
        recorder.step(() => ({
          op: isEqual ? "Match" : at > 0 ? "Shift pattern" : "Mismatch",
          lines: isEqual ? [9, 11] : at > 0 ? [9, 10] : [9],
          text: isEqual
            ? `T[${i}] and P[${at}] are both ${text[i]}. ${next} ${next === 1 ? "character matches" : "characters match"}.`
            : at > 0
              ? `T[${i}] is ${text[i]}, but P[${at}] is ${pattern[at]}. The last ${next} matched ${next === 1 ? "character is" : "characters are"} also the start of the pattern, so it moves ${at - next} ${at - next === 1 ? "place" : "places"} and i stays.`
              : `T[${i}] is ${text[i]}, not ${pattern[0]}. Nothing matches here, so the next character of the text is read.`,
          ...(!isEqual && at > 0 && { formula: `j = π[${at - 1}] = ${next}` }),
          vars: { i, j: at },
          counters: counters(),
          views: [
            alignment(text, pattern, i - at, {
              ...matched(at),
              [at]: isEqual ? "current" : "bad",
            }),
            table(),
            matchList(found),
          ],
        }));
        j = next;
        if (isEqual || at === 0) break;
      }
      if (j < m) continue;
      found.push(i - m + 1);
      j = pi[m - 1] ?? 0;
      const kept = j;
      recorder.step(() => ({
        op: "Found",
        lines: [12],
        text: `The pattern occurs at index ${i - m + 1}. ${kept > 0 ? `Its last ${kept} ${kept === 1 ? "character" : "characters"} can already be the start of another match.` : "Nothing of it can be reused, so matching starts again."}`,
        vars: { i, j: kept },
        counters: counters(),
        views: [alignment(text, pattern, i - m + 1, matched(m)), table(), matchList(found)],
      }));
    }
    recorder.step(() => ({
      op: "Finished",
      lines: [9],
      text: `The text was read once. ${comparisons} character comparisons were needed, including those for the prefix function.`,
      result: describeMatches(found),
      counters: counters(),
      views: [alignment(text, pattern, n - m), table(), matchList(found)],
    }));
    return found;
  },
});

const SEPARATOR = "#";

export const zAlgorithm = defineAlgorithm({
  pseudocode: [
    "Z-MATCH(T, P)",
    "  S ← P + # + T",
    "  l ← 0; r ← 0",
    "  for i ← 1 to |S| − 1",
    "    if i < r: Z[i] ← min(r − i, Z[i − l])",
    "    else Z[i] ← 0",
    "    while S[Z[i]] = S[i + Z[i]]: Z[i] ← Z[i] + 1",
    "    if i + Z[i] > r: l ← i; r ← i + Z[i]",
    "    if Z[i] = |P|: report a match at i − |P| − 1",
  ],
  legend: [
    ["idle", "Not compared"],
    ["path", "Inside the window [l, r)"],
    ["current", "Compared, equal"],
    ["bad", "Compared, different"],
    ["done", "Occurrence of the pattern"],
  ],
  facts: [
    [
      "Z array",
      "Z[i] is the length of the longest substring starting at i that is also a prefix of S.",
    ],
    ["Window", "[l, r) is the prefix match found so far that reaches farthest to the right."],
  ],
  fields: fields("ABABABCABABC", "ABABC"),
  check(values) {
    if (`${values.text}${values.pattern}`.includes(SEPARATOR))
      return {
        message: `The character ${SEPARATOR} separates pattern and text here, so neither may contain it.`,
      };
    return patternIssue(values);
  },
  run({ text, pattern }, recorder) {
    const s = pattern + SEPARATOR + text;
    const m = pattern.length;
    const z: (number | null)[] = [null];
    const found: number[] = [];
    let comparisons = 0;
    let [l, r] = [0, 0];
    const view = (marks: Readonly<Record<number, Tone>> = {}) => {
      const window: Record<number, Tone> = {};
      for (let k = l; k < r; k++) window[k] = "path";
      for (const at of found) for (let k = 0; k < m; k++) window[at + m + 1 + k] = "done";
      return prefixTable("S = P # T", "Z", s, z, { ...window, ...marks }, "stage");
    };
    const step = (
      details: { op: string; lines: number[]; text: string; formula?: string; result?: string },
      vars: Record<string, number>,
      marks: Readonly<Record<number, Tone>> = {},
    ) =>
      recorder.step(() => ({
        ...details,
        vars: { ...vars, l, r },
        counters: { comparisons },
        views: [view(marks), matchList(found)],
      }));
    step(
      {
        op: "Join strings",
        lines: [1, 2, 3],
        text: `The pattern, a separator and the text form one string. Wherever a prefix of length ${m} starts again, the pattern occurs.`,
      },
      { i: 0 },
    );
    for (let i = 1; i < s.length; i++) {
      let length = 0;
      if (i < r) {
        const copy = z[i - l] ?? 0;
        length = Math.min(r - i, copy);
        z[i] = length;
        step(
          {
            op: "Reuse",
            lines: [4, 5],
            text: `Index ${i} lies in the window, which repeats the prefix. Index ${i - l} is the same place there, so ${length} ${length === 1 ? "character is" : "characters are"} known to match.`,
            formula: `min(${r} − ${i}, Z[${i - l}]) = min(${r - i}, ${copy}) = ${length}`,
          },
          { i },
          { [i]: "current" },
        );
        // Strictly inside the window, the copied value is already exact.
        if (copy < r - i) continue;
      }
      z[i] = length;
      for (;;) {
        const other = i + length;
        if (other >= s.length) break;
        comparisons++;
        const isEqual = s[length] === s[other];
        const at = length;
        if (isEqual) z[i] = ++length;
        step(
          {
            op: isEqual ? "Match" : "Mismatch",
            lines: isEqual ? [4, 7] : [4, 6, 7],
            text: isEqual
              ? `S[${at}] and S[${other}] are both ${s[at]}, so Z[${i}] grows to ${length}.`
              : `S[${at}] is ${s[at]} and S[${other}] is ${s[other]}, so Z[${i}] is ${length}.`,
          },
          { i },
          { [at]: isEqual ? "current" : "bad", [other]: isEqual ? "current" : "bad" },
        );
        if (!isEqual) break;
      }
      if (i + length > r) {
        [l, r] = [i, i + length];
        step(
          {
            op: "Move window",
            lines: [8],
            text: `This match reaches index ${r - 1}, farther than any before, so it becomes the window.`,
          },
          { i },
        );
      }
      if (length === m) {
        found.push(i - m - 1);
        step(
          {
            op: "Found",
            lines: [9],
            text: `Z[${i}] equals the length of the pattern, so it occurs in the text at index ${i - m - 1}.`,
            formula: `${i} − ${m} − 1 = ${i - m - 1}`,
          },
          { i },
        );
      }
    }
    step(
      {
        op: "Finished",
        lines: [4],
        text: `The Z array is complete after ${comparisons} character comparisons.`,
        result: describeMatches(found),
      },
      { i: s.length - 1 },
    );
    return found;
  },
});
