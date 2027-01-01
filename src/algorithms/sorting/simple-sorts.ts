import { arrayField, ArrayTrace, SORT_EXAMPLE, SORT_LEGEND } from "@/algorithms/shared/array-trace";
import { defineAlgorithm } from "@/engine/execute";

const fields = { values: arrayField(SORT_EXAMPLE) };

export const bubbleSort = defineAlgorithm({
  pseudocode: [
    "BUBBLE-SORT(A)",
    "  for end ← n − 1 down to 1",
    "    swapped ← false",
    "    for j ← 0 to end − 1",
    "      if A[j] > A[j + 1]",
    "        swap A[j] and A[j + 1]; swapped ← true",
    "    if not swapped: stop",
  ],
  legend: SORT_LEGEND.filter(([tone]) => tone !== "current"),
  fields,
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    for (let end = t.length - 1; end > 0; end--) {
      let swapped = false;
      t.step({
        op: "New pass",
        lines: [2, 3],
        text: `This pass moves the largest remaining value to index ${end}.`,
        vars: { end },
      });
      for (let j = 0; j < end; j++) {
        const [a, b] = [t.at(j), t.at(j + 1)];
        const vars = { end, j };
        const outOfOrder = t.less(b, a);
        t.step({
          op: "Compare",
          lines: [4, 5],
          text: outOfOrder
            ? `${a} is larger than ${b}, so they are out of order.`
            : `${a} is not larger than ${b}, so they stay.`,
          vars,
          marks: { [j]: "compare", [j + 1]: "compare" },
        });
        if (outOfOrder) {
          t.swap(j, j + 1);
          swapped = true;
          t.step({
            op: "Swap",
            lines: [6],
            text: `${a} and ${b} change places.`,
            vars,
            marks: { [j]: "bad", [j + 1]: "bad" },
          });
        }
      }
      t.settle(end, end, "done");
      if (!swapped) {
        t.step({
          op: "Stop early",
          lines: [7],
          text: "The pass made no swap, so every neighbor is in order and the array is sorted.",
          vars: { end },
        });
        break;
      }
    }
    return t.finishSort([1]);
  },
});

export const selectionSort = defineAlgorithm({
  pseudocode: [
    "SELECTION-SORT(A)",
    "  for i ← 0 to n − 2",
    "    min ← i",
    "    for j ← i + 1 to n − 1",
    "      if A[j] < A[min]",
    "        min ← j",
    "    if min ≠ i: swap A[i] and A[min]",
  ],
  legend: SORT_LEGEND,
  fields,
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    for (let i = 0; i < t.length - 1; i++) {
      let min = i;
      t.step({
        op: "New position",
        lines: [2, 3],
        text: `Index ${i} needs the smallest remaining value. ${t.at(i)} is the first candidate.`,
        vars: { i, min },
        marks: { [i]: "current" },
      });
      for (let j = i + 1; j < t.length; j++) {
        const before = min;
        const smaller = t.less(t.at(j), t.at(min));
        if (smaller) min = j;
        t.step({
          op: smaller ? "New minimum" : "Compare",
          lines: smaller ? [4, 5, 6] : [4, 5],
          text: smaller
            ? `${t.at(j)} is smaller than ${t.at(before)}, so it becomes the minimum.`
            : `${t.at(j)} is not smaller than ${t.at(min)}.`,
          vars: { i, j, min },
          marks: { [j]: "compare", [min]: "current" },
          pointers: { i, min },
        });
      }
      const value = t.at(min);
      if (min !== i) {
        t.swap(i, min);
        t.step({
          op: "Swap",
          lines: [7],
          text: `The minimum ${value} moves to index ${i}.`,
          vars: { i, min },
          marks: { [i]: "bad", [min]: "bad" },
        });
      } else {
        t.step({
          op: "Keep",
          lines: [7],
          text: `The minimum ${value} is already at index ${i}.`,
          vars: { i, min },
          marks: { [i]: "current" },
        });
      }
      t.settle(i, i, "done");
    }
    return t.finishSort([1]);
  },
});

export const insertionSort = defineAlgorithm({
  pseudocode: [
    "INSERTION-SORT(A)",
    "  for i ← 1 to n − 1",
    "    key ← A[i]; j ← i − 1",
    "    while j ≥ 0 and A[j] > key",
    "      A[j + 1] ← A[j]; j ← j − 1",
    "    A[j + 1] ← key",
  ],
  legend: [
    ["idle", "Unsorted"],
    ["compare", "Compared"],
    ["bad", "Shifted"],
    ["current", "Key"],
    ["done", "Sorted prefix"],
  ],
  fields,
  run({ values }, recorder) {
    const t = new ArrayTrace(values, recorder);
    if (t.length > 0) t.settle(0, 0, "done");
    for (let i = 1; i < t.length; i++) {
      const item = t.item(i);
      const key = item.value;
      let j = i - 1;
      t.step({
        op: "Take key",
        lines: [2, 3],
        text: `${key} is lifted out and will be inserted into the sorted prefix.`,
        vars: { i, key },
        marks: { [i]: "current" },
      });
      while (j >= 0) {
        const larger = t.less(key, t.at(j));
        t.step({
          op: "Compare",
          lines: [4],
          text: larger
            ? `${t.at(j)} is larger than ${key}, so it must move right.`
            : `${t.at(j)} is not larger than ${key}. The key belongs right after it.`,
          vars: { i, key, j },
          marks: { [j]: "compare", [j + 1]: "current" },
        });
        if (!larger) break;
        t.write(j + 1, t.item(j));
        t.step({
          op: "Shift",
          lines: [5],
          text: `${t.at(j)} is copied one position to the right, leaving a gap at index ${j}.`,
          vars: { i, key, j },
          marks: { [j + 1]: "bad", [j]: "off" },
        });
        j--;
      }
      if (j + 1 !== i) t.write(j + 1, item);
      t.settle(0, i, "done");
      t.step({
        op: "Insert",
        lines: [6],
        text:
          j + 1 === i
            ? `${key} is already in the right place.`
            : `${key} fills the gap at index ${j + 1}. The first ${i + 1} values are sorted.`,
        vars: { i, key },
        marks: { [j + 1]: "current" },
      });
    }
    return t.finishSort([1]);
  },
});
