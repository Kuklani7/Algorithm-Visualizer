import type { Issue } from "@/types/algorithm";
import type { TextField } from "@/types/input";
import type { SequenceView, TableView, Tone } from "@/types/view";

export const textField = (label: string, value: string, maxLength: number): TextField => ({
  type: "text",
  label,
  default: value,
  maxLength,
  help: `Up to ${maxLength} characters. Upper and lower case are different.`,
});

export function patternIssue({ text, pattern }: { text: string; pattern: string }): Issue | null {
  if (pattern === "")
    return { message: "The pattern is empty. Enter at least one character to search for." };
  if (pattern.length > text.length)
    return { message: "The pattern is longer than the text, so it cannot occur in it." };
  return null;
}

/** Shows spaces, which would otherwise be invisible in a table. */
const visible = (c: string | undefined) => (c === " " ? "␣" : (c ?? ""));

/** The pattern below the text, at its current position. `marks` refer to pattern positions. */
export function alignment(
  text: string,
  pattern: string,
  shift: number,
  marks: Readonly<Record<number, Tone>> = {},
): TableView {
  return {
    kind: "table",
    title: "Alignment",
    slot: "stage",
    corner: "Index",
    columns: [...text].map((_, i) => String(i)),
    rows: [
      {
        label: "Text",
        cells: [...text].map((c, i) => ({
          value: visible(c),
          tone: marks[i - shift] ?? "idle",
        })),
      },
      {
        label: "Pattern",
        cells: [...text].map((_, i) => {
          const k = i - shift;
          const c = k >= 0 ? pattern[k] : undefined;
          return c === undefined
            ? { value: "", tone: "off" }
            : { value: visible(c), tone: marks[k] ?? "idle" };
        }),
      },
    ],
  };
}

/** Marks the first `count` positions as matched. */
export const matched = (count: number): Record<number, Tone> =>
  Object.fromEntries(Array.from({ length: count }, (_, k) => [k, "done" as const]));

export const matchList = (found: readonly number[]): SequenceView => ({
  kind: "sequence",
  title: "Matches at index",
  items: found.map((i) => ({ id: String(i), label: String(i), tone: "done" })),
});

export const describeMatches = (found: readonly number[]): string =>
  found.length === 0
    ? "No match"
    : `${found.length} ${found.length === 1 ? "match" : "matches"} at index ${found.join(", ")}`;

export const STRING_LEGEND: readonly (readonly [Tone, string])[] = [
  ["idle", "Not compared yet"],
  ["current", "Compared, equal"],
  ["bad", "Compared, different"],
  ["done", "Known to match"],
];
