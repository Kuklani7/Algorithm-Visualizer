import type { Recorder } from "@/engine/recorder";
import type { IntsField } from "@/types/input";
import type { StepInput } from "@/types/step";
import type { ArrayView, Tone, View } from "@/types/view";

interface Item {
  readonly value: number;
  /** Index in the input, which makes stability observable. */
  readonly origin: number;
}

export type ArrayStep = Omit<StepInput, "views" | "counters"> & {
  /** Highlights for this step only. */
  readonly marks?: Readonly<Record<number, Tone>>;
  readonly pointers?: Readonly<Record<string, number>>;
  readonly ranges?: ArrayView["ranges"];
  readonly views?: readonly View[];
};

/** An instrumented array that counts what sorting algorithms are judged by. */
export class ArrayTrace {
  readonly items: Item[];
  /** Highlights that last until changed, e.g. the sorted region. */
  readonly settled = new Map<number, Tone>();
  /** A swap counts once as a swap and never as writes. */
  readonly counters: { comparisons: number; swaps: number; writes: number };
  readonly #recorder: Recorder;

  constructor(values: readonly number[], recorder: Recorder) {
    this.items = values.map((value, origin) => ({ value, origin }));
    this.counters = { comparisons: 0, swaps: 0, writes: 0 };
    this.#recorder = recorder;
  }

  get length(): number {
    return this.items.length;
  }
  get values(): number[] {
    return this.items.map((item) => item.value);
  }
  at(i: number): number {
    return this.item(i).value;
  }
  item(i: number): Item {
    const item = this.items[i];
    if (!item) throw new RangeError(`Index ${i} is outside the array`);
    return item;
  }
  /** Compares two values and counts it. */
  less(a: number, b: number): boolean {
    this.counters.comparisons++;
    return a < b;
  }
  swap(i: number, j: number): void {
    const a = this.item(i);
    this.items[i] = this.item(j);
    this.items[j] = a;
    this.counters.swaps++;
  }
  write(i: number, item: Item): void {
    this.items[i] = item;
    this.counters.writes++;
  }
  settle(from: number, to: number, tone: Tone): void {
    for (let i = from; i <= to; i++) this.settled.set(i, tone);
  }

  step({ marks = {}, pointers = {}, ranges = [], views = [], ...details }: ArrayStep): void {
    this.#recorder.step(() => ({
      ...details,
      counters: { ...this.counters },
      views: [
        {
          kind: "array",
          title: "Array",
          slot: "stage",
          bars: true,
          cells: this.items.map(({ value }, i) => ({
            value,
            tone: marks[i] ?? this.settled.get(i) ?? "idle",
          })),
          pointers: Object.entries(pointers).map(([name, index]) => ({ name, index })),
          ranges,
        },
        ...views,
      ],
    }));
  }

  /** Closing step for sorting algorithms, and their return value. */
  finishSort(lines: readonly number[]) {
    this.settle(0, this.length - 1, "done");
    this.step({
      op: "Finished",
      lines,
      text:
        this.length < 2
          ? "An array with fewer than two values is already sorted."
          : "Every value is in its final position.",
      result: this.length === 0 ? "Empty array" : `Sorted: ${this.values.join(", ")}`,
    });
    return { values: this.values, origins: this.items.map((item) => item.origin) };
  }
}

export const SORT_LEGEND: readonly (readonly [Tone, string])[] = [
  ["idle", "Unsorted"],
  ["compare", "Compared"],
  ["bad", "Swapped or moved"],
  ["current", "Key, pivot or minimum"],
  ["done", "Sorted"],
];

export function arrayField(
  values: readonly number[],
  options: Partial<Omit<IntsField, "type" | "default">> = {},
): IntsField {
  return {
    type: "ints",
    label: "Array",
    default: values,
    min: -99,
    max: 99,
    minLength: 0,
    maxLength: 24,
    help: "Up to 24 values, so that every step stays readable.",
    ...options,
  };
}
export const SORT_EXAMPLE = [38, 27, 43, 3, 9, 82, 10, 27];
