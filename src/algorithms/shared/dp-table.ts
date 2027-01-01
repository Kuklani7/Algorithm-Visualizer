import type { TableView, Tone } from "@/types/view";

type Marks = readonly (readonly [row: number, column: number, tone: Tone])[];

interface DpTableOptions {
  readonly title: string;
  readonly corner?: string;
  readonly columns: readonly (string | number)[];
  readonly rows: readonly string[];
  /** Rows of input shown above the table, aligned with its columns. */
  readonly given?: readonly {
    readonly label: string;
    readonly values: readonly (string | number)[];
  }[];
}

/** A DP table that remembers how each cell was computed. Empty cells stay `null`, never 0. */
export class DpTable {
  readonly #cells: ({ value: string; note: string } | null)[][];
  readonly #options: DpTableOptions;

  constructor(options: DpTableOptions) {
    this.#options = options;
    this.#cells = options.rows.map(() => options.columns.map(() => null));
  }

  set(row: number, column: number, value: string | number, note: string): void {
    const cells = this.#cells[row];
    if (cells) cells[column] = { value: String(value), note };
  }

  view(marks: Marks = [], slot: "stage" | "panel" = "stage"): TableView {
    const { title, corner, columns, rows, given = [] } = this.#options;
    const tones = new Map(marks.map(([r, c, tone]) => [`${r},${c}`, tone]));
    return {
      kind: "table",
      title,
      slot,
      ...(corner && { corner }),
      columns: columns.map(String),
      rows: [
        ...given.map(({ label, values }) => ({
          label,
          cells: columns.map((_, c) => ({ value: String(values[c] ?? ""), tone: "idle" as const })),
        })),
        ...rows.map((label, r) => ({
          label,
          cells: columns.map((_, c) => {
            const cell = this.#cells[r]?.[c];
            const tone = tones.get(`${r},${c}`);
            return {
              value: cell?.value ?? null,
              ...(cell && { note: cell.note }),
              ...(tone && { tone }),
            };
          }),
        })),
      ],
    };
  }
}

export const DP_LEGEND: readonly (readonly [Tone, string])[] = [
  ["current", "Being computed"],
  ["compare", "Dependency"],
  ["path", "Reconstruction"],
];
