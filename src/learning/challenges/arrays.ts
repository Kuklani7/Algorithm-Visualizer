import { countInversions } from "@/algorithms/divide-and-conquer";
import { binarySearch, lowerBound } from "@/algorithms/searching";
import { execute } from "@/engine/execute";
import { heapSort, quickSort, selectionSort } from "@/algorithms/sorting";
import { silentRecorder } from "@/engine/recorder";
import type { AlgorithmModule } from "@/types/algorithm";
import type { Values } from "@/types/input";
import type { Step } from "@/types/step";
import { createRandom, randomInt } from "@/utils/random";
import { distinctNumbers, sampleNumbers } from "../samples";
import { arrayFigure, choice, numberList, numeric, type Challenge } from "./types";

/** The array as it looks at the first step that satisfies the condition. */
function arrayAt(module: AlgorithmModule, values: Values, isStep: (step: Step) => boolean) {
  const { history } = execute(module, values);
  for (let i = 0; i < history.length; i++) {
    const step = history.at(i);
    const view = step?.views.find((v) => v.kind === "array");
    if (step && isStep(step) && view?.kind === "array")
      return view.cells.map((cell) => Number(cell?.value));
  }
  throw new Error("The execution has no such step.");
}

export const ARRAY_CHALLENGES: readonly Challenge[] = [
  {
    id: "insertion-shifts",
    title: "Making room",
    category: "Sorting",
    difficulty: "Beginner",
    objective: "Count the work of insertion sort without running it.",
    related: ["insertion-sort", "count-inversions"],
    create: (seed) => {
      const values = distinctNumbers(seed, 6, 1, 20);
      const shifts = countInversions.run({ values }, silentRecorder);
      const first = values.slice(1).filter((v) => v < (values[0] ?? 0)).length;
      return {
        views: [arrayFigure(values)],
        statement:
          "Insertion sort moves a value one position to the right whenever it is larger than the key. How many such moves does it make on this array?",
        ...numeric(shifts),
        hints: [
          "Every move fixes exactly one pair of values that is in the wrong order.",
          `The first value, ${values[0]}, has ${first} smaller ${first === 1 ? "value" : "values"} after it.`,
          "Count the smaller values after each position and add the counts.",
        ],
        explanation: `The array has ${shifts} pairs in the wrong order. They are called inversions, and insertion sort needs one move for each of them. That is why it is fast on nearly sorted data.`,
      };
    },
  },
  {
    id: "selection-passes",
    title: "Three passes later",
    category: "Sorting",
    difficulty: "Beginner",
    objective: "Follow selection sort for a few passes.",
    related: ["selection-sort"],
    create: (seed) => {
      const values = distinctNumbers(seed, 7, 1, 30);
      const after = arrayAt(
        selectionSort,
        { values },
        (s) => (s.op === "Swap" || s.op === "Keep") && s.vars?.i === 2,
      );
      return {
        views: [arrayFigure(values)],
        statement:
          "Selection sort swaps the smallest remaining value into the next position. What does the array look like after the first 3 passes?",
        ...numberList(after),
        hints: [
          "Each pass ends with at most one swap. All other values stay where they are.",
          `The smallest value is ${Math.min(...values)}, at index ${values.indexOf(Math.min(...values))}.`,
          `Swap it with index 0. Then do the same for index 1 and index 2 with the values that remain.`,
        ],
        explanation: `The array becomes ${after.join(", ")}. The first three values are in their final positions.`,
      };
    },
  },
  {
    id: "partition",
    title: "Around the pivot",
    category: "Sorting",
    difficulty: "Advanced",
    objective: "Carry out one partition step of quick sort.",
    related: ["quick-sort"],
    create: (seed) => {
      const values = distinctNumbers(seed, 7, 1, 30);
      const after = arrayAt(
        quickSort,
        { values, pivot: "last", seed: 1 },
        (s) => s.op === "Place pivot",
      );
      const pivot = values.at(-1) ?? 0;
      const smaller = values.filter((v) => v < pivot).length;
      return {
        views: [arrayFigure(values)],
        statement: `Quick sort uses the last value, ${pivot}, as the pivot. It goes from left to right and swaps every smaller value to the front part. At the end it swaps the pivot into place. What does the array look like after this step?`,
        ...numberList(after),
        hints: [
          "The front part grows by one with every smaller value. Each of them is swapped with the first value behind the front part.",
          `${smaller} ${smaller === 1 ? "value is" : "values are"} smaller than ${pivot}, so the pivot ends up at index ${smaller}.`,
          `Go through the values from index 0. When one is smaller than ${pivot}, swap it with the value right after the front part.`,
        ],
        explanation: `The result is ${after.join(", ")}. The pivot is in its final position. The two sides still have to be sorted.`,
      };
    },
  },
  {
    id: "build-heap",
    title: "From array to heap",
    category: "Sorting",
    difficulty: "Advanced",
    objective: "Build a max-heap in place.",
    related: ["heap-sort", "binary-heap"],
    create: (seed) => {
      const values = distinctNumbers(seed, 7, 1, 30);
      const after = arrayAt(heapSort, { values }, (s) => s.op === "Heap built");
      return {
        views: [arrayFigure(values)],
        statement:
          "Heap sort first turns the array into a max-heap. It sifts down the values at indices 2, 1 and 0, in this order. What does the array look like afterward?",
        ...numberList(after),
        hints: [
          "The children of index i are at 2i + 1 and 2i + 2. Sifting down swaps a value with its larger child until no child is larger.",
          `Index 2 holds ${values[2]}, and its children hold ${values[5]} and ${values[6]}.`,
          "Start with index 2, then index 1. Index 0 comes last and may move down two levels.",
        ],
        explanation: `The heap is ${after.join(", ")}. The largest value is at the front, and no parent is smaller than its children.`,
      };
    },
  },
  {
    id: "stability",
    title: "Same value, same order",
    category: "Sorting",
    difficulty: "Intermediate",
    objective: "Recognize what makes a sorting algorithm stable.",
    related: ["merge-sort", "insertion-sort", "quick-sort"],
    create: () => ({
      views: [],
      statement:
        "You sorted a list of students by name. Now you sort the same list by grade, and students with the same grade should stay in alphabetical order. Which algorithm guarantees that?",
      ...choice(
        [
          [
            "Merge sort",
            "Merge sort takes from the left half when both values are equal, so equal values keep their order.",
          ],
          [
            "Heap sort",
            "Heap sort moves values over long distances, so equal values can change their order.",
          ],
          [
            "Quick sort with swaps",
            "Swapping values across the pivot can change the order of equal values.",
          ],
          [
            "Selection sort with swaps",
            "The swapped value can jump over another one with the same grade.",
          ],
        ],
        0,
      ),
      hints: [
        "A sort that keeps the order of equal values is called stable.",
        "Long-distance swaps are what usually destroys that order.",
        "Look for the algorithm that never moves a value past an equal one.",
      ],
      explanation:
        "Merge sort and insertion sort are stable. The usual versions of heap sort, quick sort and selection sort are not.",
    }),
  },
  {
    id: "binary-probes",
    title: "Which positions are checked?",
    category: "Searching",
    difficulty: "Beginner",
    objective: "Follow the middle positions of a binary search.",
    related: ["binary-search"],
    create: (seed) => {
      const values = distinctNumbers(seed, 11, 1, 60).sort((a, b) => a - b);
      const target = values[randomInt(createRandom(seed), 0, values.length - 1)] ?? 0;
      const { history } = execute(binarySearch, { values, target });
      const probes: number[] = [];
      for (let i = 0; i < history.length; i++) {
        const step = history.at(i);
        if (step?.op === "Check middle") probes.push(Number(step.vars?.mid));
      }
      return {
        views: [arrayFigure(values)],
        statement: `Binary search looks for ${target} in this array of ${values.length} values. Which indices does it check, in order? The middle is rounded down.`,
        ...numberList(probes),
        hints: [
          "The search always checks the middle of the remaining range.",
          `The first range goes from index 0 to index ${values.length - 1}, so the first middle is ${probes[0]}.`,
          `Compare the value there with ${target}, drop one side and compute the next middle.`,
        ],
        explanation: `The checked indices are ${probes.join(", ")}. A linear search would have needed ${values.indexOf(target) + 1} checks.`,
      };
    },
  },
  {
    id: "lower-bound",
    title: "The first of many",
    category: "Searching",
    difficulty: "Intermediate",
    objective: "Find where a value would be inserted in a sorted array.",
    related: ["lower-bound", "upper-bound"],
    create: (seed) => {
      const values = sampleNumbers(seed, 10, 1, 7).sort((a, b) => a - b);
      const target = randomInt(createRandom(seed + 5), 1, 8);
      const answer = lowerBound.run({ values, target }, silentRecorder);
      return {
        views: [arrayFigure(values)],
        statement: `What is the lower bound of ${target}, the first index whose value is at least ${target}? If there is none, answer with the length of the array.`,
        ...numeric(answer, {
          [values.lastIndexOf(target)]:
            "That index holds the value, but an earlier one does as well.",
          [values.lastIndexOf(target) + 1]:
            "That is the upper bound, the first index with a larger value.",
        }),
        hints: [
          "The lower bound separates the values that are smaller than the target from all others.",
          `${answer} ${answer === 1 ? "value is" : "values are"} smaller than ${target}.`,
          "Count the smaller values. The first index after them is the answer.",
        ],
        explanation: `${answer} ${answer === 1 ? "value is" : "values are"} smaller than ${target}, so the lower bound is ${answer}.`,
      };
    },
  },
  {
    id: "search-worst-case",
    title: "How many checks at most?",
    category: "Searching",
    difficulty: "Intermediate",
    objective: "Connect the size of an array with the worst case of binary search.",
    related: ["binary-search", "linear-search"],
    create: (seed) => {
      const n = [100, 500, 1000, 2000, 5000, 1_000_000][seed % 6] ?? 1000;
      const checks = Math.floor(Math.log2(n)) + 1;
      return {
        views: [],
        statement: `A sorted array has ${n.toLocaleString("en-US")} values. How many values does binary search check at most?`,
        ...numeric(checks, {
          [checks - 1]: `After ${checks - 1} checks, one value can still be left.`,
          [n]: "That is the worst case of a linear search.",
        }),
        hints: [
          "Every check removes at least half of the values.",
          `2^${checks} is ${(2 ** checks).toLocaleString("en-US")}.`,
          `Count how often ${n.toLocaleString("en-US")} can be halved, rounded down, until nothing is left.`,
        ],
        explanation: `After ${checks} checks nothing is left, because ${n.toLocaleString("en-US")} is less than 2^${checks}. In general the number is ⌊log₂ n⌋ + 1.`,
      };
    },
  },
];
