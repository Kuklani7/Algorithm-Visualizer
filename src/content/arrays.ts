import type { AlgorithmContent } from "./types";

const SORT_PROBLEM = "Rearrange an array so that its values are in ascending order.";
const SORT_INPUT =
  "An array of whole numbers in any order. Duplicates and negative numbers are allowed.";
const SORT_EDGES = [
  "Empty arrays and arrays with one value are already sorted",
  "Arrays in which all values are equal",
];

export const ARRAYS = {
  "bubble-sort": {
    problem: SORT_PROBLEM,
    intuition:
      "Large values rise like bubbles. Swapping neighbors that are out of order carries the largest value to the end in a single pass.",
    input: SORT_INPUT,
    strategy:
      "Compare each pair of neighbors and swap them if needed. After a pass, everything behind the last swap is in its final place, so the next pass can stop there.",
    example: [
      "Take 38, 27, 43, 3.",
      "Pass 1: 38 and 27 swap, 38 and 43 stay, 43 and 3 swap. The result is 27, 38, 3, 43.",
      "Pass 2: 38 and 3 swap. The result is 27, 3, 38, 43.",
      "Pass 3: 27 and 3 swap, and the array is sorted.",
    ],
    time: "Pass i makes up to n − i comparisons, which add up to n(n − 1)/2. Remembering the last swap reduces a sorted input to a single pass of n − 1 comparisons.",
    space: "Values are swapped within the array.",
    correctness: [
      [
        "Loop invariant",
        "After each pass, the values behind the boundary are the largest ones, in sorted order.",
      ],
      [
        "Stability",
        "Only neighbors with left > right are swapped, so equal values never pass each other.",
      ],
    ],
    mistakes: [
      "Using ≥ in the comparison, which breaks stability",
      "Always making n passes even when nothing changes",
    ],
    edgeCases: SORT_EDGES,
    applications: ["Teaching swaps and loop invariants", "Checking whether data is already sorted"],
  },
  "selection-sort": {
    problem: SORT_PROBLEM,
    intuition:
      "Find the smallest value and put it first. Then find the smallest of the rest and put it second, and so on.",
    input: SORT_INPUT,
    strategy: "For each position, scan the unsorted part for its minimum and swap it into place.",
    example: [
      "Take 38, 27, 43, 3.",
      "The minimum 3 swaps with 38: 3, 27, 43, 38.",
      "The minimum of the rest is 27, already in place.",
      "38 swaps with 43, and the array is sorted.",
    ],
    time: "The scan does not depend on the values, so every input costs n(n − 1)/2 comparisons. There are at most n − 1 swaps.",
    space: "Only the index of the minimum is stored.",
    correctness: [
      [
        "Loop invariant",
        "Before step i, the first i positions hold the i smallest values in order.",
      ],
    ],
    mistakes: [
      "Swapping at every smaller value instead of once per scan",
      "Assuming that it is stable: the swap can carry a value past an equal one",
    ],
    edgeCases: SORT_EDGES,
    applications: [
      "Situations in which writing is far more expensive than reading",
      "Very small arrays",
    ],
  },
  "insertion-sort": {
    problem: SORT_PROBLEM,
    intuition:
      "This is how many people sort playing cards: take the next card and slide it into its place among the cards already in hand.",
    input: SORT_INPUT,
    strategy:
      "Keep the left part sorted. Take the next value, shift larger values one position to the right, and write the value into the gap.",
    example: [
      "Take 38, 27, 43, 3.",
      "27 is smaller than 38: shift 38 and insert 27 to get 27, 38, 43, 3.",
      "43 stays where it is.",
      "3 is smaller than all three: they shift, and 3 goes to the front.",
    ],
    time: "A value moves past each larger value before it, so the work is O(n + number of inversions). That is O(n) for nearly sorted input and O(n²) for reversed input.",
    space: "Only the value being inserted is held outside the array.",
    correctness: [
      [
        "Loop invariant",
        "Before step i, the first i values are the original first i values in sorted order.",
      ],
      ["Stability", "Shifting stops at an equal value, so equal values keep their order."],
    ],
    mistakes: [
      "Overwriting the value before saving it",
      "Shifting equal values, which breaks stability",
    ],
    edgeCases: [...SORT_EDGES, "Nearly sorted arrays are its best case"],
    applications: [
      "Small ranges inside library sorts such as Timsort",
      "Data that arrives one value at a time",
      "Nearly sorted data",
    ],
  },
  "merge-sort": {
    problem: SORT_PROBLEM,
    intuition:
      "Two sorted lists are easy to merge: compare their front values and take the smaller one. Splitting down to single values makes everything sorted at the start.",
    input: SORT_INPUT,
    strategy:
      "Split the array in half, sort both halves recursively, and merge them with the help of an auxiliary array.",
    example: [
      "Take 38, 27, 43, 3.",
      "Split into [38, 27] and [43, 3], and then into single values.",
      "Merge to [27, 38] and [3, 43].",
      "Merge again: 3, then 27, then 38, then 43.",
    ],
    time: "T(n) = 2T(n/2) + O(n). The recursion has log₂ n levels, and merging costs O(n) on each, whatever the values are.",
    space: "The auxiliary array holds n values. The recursion adds O(log n).",
    correctness: [
      [
        "Induction",
        "Single values are sorted. If both halves are sorted, the merge always takes the smallest value that is left, so the result is sorted.",
      ],
      ["Stability", "On a tie, the value from the left half is taken first."],
    ],
    mistakes: [
      "Taking from the right half on ties, which breaks stability",
      "Forgetting to copy the rest when one half is used up",
      "Allocating new arrays at every level",
    ],
    edgeCases: [...SORT_EDGES, "Odd lengths split into halves that differ by one"],
    applications: [
      "Sorting linked lists",
      "Sorting files larger than memory",
      "Stable library sorts for objects",
    ],
  },
  "quick-sort": {
    problem: SORT_PROBLEM,
    intuition:
      "Choose a pivot and move smaller values to its left. The pivot is then in its final place, and both sides can be sorted independently.",
    input: `${SORT_INPUT} You can choose how the pivot is selected.`,
    strategy:
      "Partition the range around the pivot (Lomuto's scheme), then sort the part before it and the part after it. No merge step is needed.",
    example: [
      "Take 38, 27, 43, 3, 9 with the last value, 9, as pivot.",
      "Only 3 is smaller, so it moves to the front and 9 is placed behind it: 3, 9, 43, 38, 27.",
      "The left part is a single value.",
      "The right part [43, 38, 27] is partitioned in the same way.",
    ],
    time: "If the pivot splits evenly, T(n) = 2T(n/2) + O(n) = O(n log n). If it is always the smallest or largest value, T(n) = T(n − 1) + O(n) = O(n²). A random pivot makes the average case expected on every input with distinct values.",
    space:
      "Partitioning is in place. The recursion stack has O(log n) frames on average and O(n) in the worst case, unless the smaller part is always handled first.",
    correctness: [
      [
        "Partition invariant",
        "During the scan, values before i are smaller than the pivot, and values from i to j − 1 are not.",
      ],
      [
        "Induction",
        "After partitioning, no value has to cross the pivot, so sorting both parts sorts the range.",
      ],
    ],
    mistakes: [
      "Always choosing the last value on sorted input, which is the worst case",
      "Including the pivot in a recursive call, which may never end",
    ],
    edgeCases: [
      ...SORT_EDGES,
      "Many duplicates make Lomuto's partition quadratic; three-way partitioning avoids that",
    ],
    applications: [
      "Library sorts for primitive values, usually combined with other sorts",
      "In-memory sorting where cache efficiency matters",
    ],
  },
  "heap-sort": {
    problem: SORT_PROBLEM,
    intuition:
      "A max-heap keeps its largest value at the root. Move the root to the end, repair the heap, and repeat.",
    input: SORT_INPUT,
    strategy:
      "Build a max-heap inside the array from the bottom up. Then swap the root with the last value of the heap, shrink the heap by one, and sift the new root down.",
    example: [
      "Take 3, 27, 43, 38.",
      "Building the heap gives 43, 38, 3, 27.",
      "Swap 43 with 27 and sift 27 down: 38, 27, 3 | 43.",
      "Two more extractions leave 3, 27, 38, 43.",
    ],
    time: "Building costs O(n), because most nodes are near the bottom and sift only a little. Each of the n − 1 extractions costs O(log n).",
    space: "The heap is the array itself, and sifting down needs no recursion.",
    correctness: [
      [
        "Loop invariant",
        "The first part is a max-heap, the rest is sorted, and no value in the heap is larger than any value in the sorted part.",
      ],
    ],
    mistakes: [
      "Using a min-heap, which produces descending order in place",
      "Sifting past the end of the shrunken heap",
      "Computing children with 2i and 2i + 1 in an array that starts at 0",
    ],
    edgeCases: SORT_EDGES,
    applications: [
      "Guaranteed O(n log n) without extra memory",
      "Fallback in introsort when quick sort degenerates",
    ],
  },
  "counting-sort": {
    problem: "Sort integers whose values lie in a small range.",
    intuition:
      "If you know that five values are smaller than 7 and there is one 7, the 7 belongs at index 5. No values need to be compared with each other.",
    input:
      "Whole numbers, possibly negative. The range between the smallest and largest value is limited, because one counter is needed per possible value.",
    strategy:
      "Count how often each value occurs, turn the counts into running totals, and place the values from right to left at the positions the totals give.",
    example: [
      "Take 4, −1, 2, 4, 0.",
      "The counts for −1 to 4 are 1, 1, 1, 0, 0, 2.",
      "The running totals are 1, 2, 3, 3, 3, 5.",
      "Placing from the right gives −1, 0, 2, 4, 4.",
    ],
    time: "Counting and placing cost O(n), and the running totals cost O(k) for a range of k values. This beats the Ω(n log n) bound because it is not a comparison sort.",
    space: "One counter per possible value and an output array.",
    correctness: [
      [
        "Running totals",
        "count[v] is the number of values that are at most v, which is exactly the position after the last v.",
      ],
      [
        "Stability",
        "Going from right to left gives the last of several equal values the last of their positions.",
      ],
    ],
    mistakes: [
      "Forgetting to shift negative values by the minimum",
      "Placing from left to right, which reverses equal values",
      "Using it when the range is much larger than n",
    ],
    edgeCases: [...SORT_EDGES, "A single extreme value makes the range large"],
    applications: [
      "Sorting by age, grade or byte value",
      "The digit step of radix sort",
      "Building histograms",
    ],
  },
  "radix-sort": {
    problem: "Sort nonnegative integers one digit at a time.",
    intuition:
      "Sorting by the last digit first seems backwards, but a stable sort keeps earlier work: when two numbers agree in the current digit, they stay in the order of their lower digits.",
    input:
      "Nonnegative whole numbers. Negative numbers are refused, because their digits would sort in the wrong order.",
    strategy:
      "Distribute the numbers into ten buckets by their ones digit and collect them in order. Repeat with tens, hundreds and so on, up to the length of the largest number.",
    example: [
      "Take 170, 45, 75, 90, 2.",
      "By ones: 170, 90, 2, 45, 75.",
      "By tens: 2, 45, 170, 75, 90.",
      "By hundreds: 2, 45, 75, 90, 170.",
    ],
    time: "Each of the d digits costs O(n + 10). For a fixed number of digits, this is linear in n.",
    space: "The buckets hold all n values, plus ten lists.",
    correctness: [
      [
        "Loop invariant",
        "After pass i, the numbers are sorted by their last i digits. A stable pass by digit i + 1 orders numbers that differ there and keeps the order of those that do not.",
      ],
    ],
    mistakes: [
      "Using an unstable sort for the digits",
      "Stopping before the highest digit of the largest number",
    ],
    edgeCases: [...SORT_EDGES, "Numbers of different lengths count as having leading zeros"],
    applications: [
      "Sorting identifiers, dates and IP addresses",
      "Building suffix arrays",
      "Sorting on parallel hardware",
    ],
  },
  "linear-search": {
    problem: "Find the position of a target value in an array.",
    intuition: "Look at the values one after another until the target appears.",
    input: "Any array, sorted or not, and a target.",
    strategy: "Compare the target with each value from left to right and return the first match.",
    example: [
      "Search for 38 in 23, 5, 72, 16, 38.",
      "23, 5, 72 and 16 do not match.",
      "Index 4 holds 38, so the search ends after 5 comparisons.",
    ],
    time: "The best case is a match at index 0. If the target is absent, all n values are compared. If it is present at a random position, about n/2 are.",
    space: "Only the current index is stored.",
    correctness: [
      [
        "Loop invariant",
        "Before index i is examined, the target does not occur in the first i positions.",
      ],
    ],
    mistakes: [
      'Returning "not found" inside the loop after the first mismatch',
      "Sorting the array for a single search, which costs more than the search itself",
    ],
    edgeCases: [
      "In an empty array nothing can be found",
      "With duplicates, the first match is returned",
    ],
    applications: [
      "Small or unsorted arrays",
      "Linked lists",
      "Searching by an arbitrary condition",
    ],
  },
  "binary-search": {
    problem: "Find the position of a target value in a sorted array.",
    intuition:
      "Open a dictionary in the middle. The word you see tells you which half to keep, and each look halves what is left.",
    input: "An array in ascending order. An unsorted array is refused, with an offer to sort it.",
    strategy:
      "Keep a range that must contain the target if it exists. Compare the target with the middle value, and drop the half in which it cannot be.",
    example: [
      "Search for 23 in 2, 5, 8, 12, 16, 16, 16, 23, 38, 56, 72, 91.",
      "The middle of 0 to 11 is index 5 with value 16. That is too small, so continue with 6 to 11.",
      "Index 8 holds 38, which is too large. Continue with 6 to 7.",
      "Index 6 holds 16, and then index 7 holds 23.",
    ],
    time: "The range halves with every comparison, so at most ⌊log₂ n⌋ + 1 values are examined.",
    space: "Two indices. A recursive version would need O(log n) stack frames.",
    correctness: [
      [
        "Loop invariant",
        "If the target occurs, it is between left and right. Sorted order guarantees that a dropped half contains only values that are too small or too large.",
      ],
      ["Termination", "Every step removes at least the middle position."],
    ],
    mistakes: [
      "Setting left = mid in place of mid + 1, which can loop forever",
      "Computing (left + right) / 2 with integers that can overflow",
      "Searching in unsorted data",
    ],
    edgeCases: [
      "An empty array",
      "Targets smaller or larger than all values",
      "With duplicates, any matching index may be returned; use the bounds for the first or last one",
    ],
    applications: [
      "Looking up values in sorted data",
      "Finding the commit that introduced a bug",
      "Searching for the smallest value that satisfies a monotone condition",
    ],
  },
  "lower-bound": {
    problem: "Find the first position in a sorted array whose value is at least the target.",
    intuition:
      "The array splits into values that are too small and values that are not. Binary search finds the border between them.",
    input: "An array in ascending order and a target, which does not have to occur.",
    strategy:
      'Search the range from 0 to n, where n means "no such value". If the middle value is too small, continue after it. Otherwise keep it as a candidate and continue to its left.',
    example: [
      "Search for 16 in 2, 5, 8, 12, 16, 16, 16, 23, 38, 56, 72, 91.",
      "Index 6 holds 16. It qualifies, so the answer is at 6 or earlier.",
      "Index 3 holds 12, which is too small. Continue with 4 to 6.",
      "Indices 5 and 4 both qualify, so the answer is 4.",
    ],
    time: "The range halves in every step.",
    space: "Two indices.",
    correctness: [
      [
        "Loop invariant",
        "All values before left are smaller than the target, and all values from right on are at least the target. When left and right meet, that is the border.",
      ],
    ],
    mistakes: [
      "Starting with right = n − 1, which can never return n",
      "Setting right = mid − 1, which can skip the answer",
    ],
    edgeCases: [
      "If all values are smaller, the result is n",
      "If the target is absent, the result is where it would be inserted",
    ],
    applications: [
      "Finding the first occurrence of a value",
      "Counting values in a range, together with the upper bound",
      "Inserting into a sorted list",
    ],
  },
  "upper-bound": {
    problem: "Find the first position in a sorted array whose value is greater than the target.",
    intuition:
      "This is the lower bound with a different question: where do the values that are at most the target end?",
    input: "An array in ascending order and a target, which does not have to occur.",
    strategy:
      "Search the range from 0 to n. If the middle value is at most the target, continue after it. Otherwise keep it as a candidate and continue to its left.",
    example: [
      "Search for 16 in 2, 5, 8, 12, 16, 16, 16, 23, 38, 56, 72, 91.",
      "Index 6 holds 16, which is not greater. Continue with 7 to 12.",
      "Indices 9, 8 and 7 all hold greater values.",
      "The answer is 7. The lower bound is 4, so 16 occurs 7 − 4 = 3 times.",
    ],
    time: "The range halves in every step.",
    space: "Two indices.",
    correctness: [
      [
        "Loop invariant",
        "All values before left are at most the target, and all values from right on are greater.",
      ],
    ],
    mistakes: [
      "Confusing it with the last occurrence, which is one position earlier",
      "Using < where ≤ is needed, which turns it into the lower bound",
    ],
    edgeCases: [
      "If no value is greater, the result is n",
      "If the target is absent, lower and upper bound are equal",
    ],
    applications: [
      "Counting occurrences of a value",
      "Finding the last occurrence",
      "Assigning values to intervals",
    ],
  },
  "jump-search": {
    problem: "Find the position of a target value in a sorted array.",
    intuition:
      "Skip ahead in blocks until a block could contain the target, then look through that one block.",
    input: "An array in ascending order. An unsorted array is refused, with an offer to sort it.",
    strategy:
      "Use blocks of about √n values. Compare the target with the last value of each block, and search linearly in the first block whose last value is large enough.",
    example: [
      "Search for 56 in 12 values with blocks of 3.",
      "The blocks end with 8, 16 and 38, which are all smaller than 56.",
      "The fourth block ends with 91, so it could contain 56.",
      "Its first value, at index 9, is 56.",
    ],
    time: "With blocks of size m there are at most n/m jumps and m comparisons in a block. The sum is smallest for m = √n, which gives about 2√n.",
    space: "Only the block boundaries are stored.",
    correctness: [
      [
        "Sorted order",
        "If the last value of a block is smaller than the target, so is everything before it. The first block whose last value is large enough is the only place where the target can first occur.",
      ],
    ],
    mistakes: [
      "Reading past the end in the last block, which may be shorter",
      "Choosing it over binary search in memory, where jumping back is cheap",
    ],
    edgeCases: [
      "An empty array",
      "Lengths that are not perfect squares",
      "Targets larger than all values",
    ],
    applications: ["Media in which moving backwards is expensive", "The idea behind skip lists"],
  },
  "quick-select": {
    problem: "Find the k-th smallest value of an array without sorting it completely.",
    intuition:
      "After a partition, the pivot is in its final place. Its index tells you on which side the k-th value is, and the other side can be ignored.",
    input: "An array and a number k between 1 and n. You can choose how the pivot is selected.",
    strategy:
      "Partition the range. If the pivot landed at index k − 1, it is the answer. Otherwise continue in the one side that contains this index.",
    example: [
      "Find the 4th smallest value of 38, 27, 43, 3, 9, 82, 10, 55, 19.",
      "Partitioning around 19 puts 3, 9 and 10 before it.",
      "19 lands at index 3, which is k − 1, so 19 is the answer.",
    ],
    time: "On average the remaining range shrinks by a constant factor: n + n/2 + n/4 + … = O(n). If the pivot is always an extreme value, the cost is O(n²). Choosing the median of medians as pivot guarantees O(n).",
    space: "Partitioning is in place, and because only one side is followed, a loop is enough.",
    correctness: [
      [
        "Invariant",
        "The value that belongs at index k − 1 of the sorted array is always inside the current range.",
      ],
    ],
    mistakes: [
      "Following both sides, which is quick sort",
      "Mixing up k counted from 1 and indices counted from 0",
      "Forgetting that the array is reordered",
    ],
    edgeCases: [
      "k = 1 is the minimum and k = n the maximum",
      "Many duplicates slow down Lomuto's partition",
    ],
    applications: [
      "Medians and percentiles",
      "The k best results without a full sort",
      "Choosing pivots and split values",
    ],
  },
  "count-inversions": {
    problem:
      "Count the pairs i < j with A[i] > A[j]. The number measures how far an array is from being sorted.",
    intuition:
      "While merging two sorted halves, a value taken from the right half is smaller than everything left in the left half. That counts many inversions at once.",
    input: "An array of whole numbers. Equal values do not form an inversion.",
    strategy:
      "Run merge sort. The inversions are those inside the left half, those inside the right half, and those across both halves, which the merge step counts.",
    example: [
      "Take 5, 3, 8, 1.",
      "The left half [5, 3] has 1 inversion, and the right half [8, 1] has 1.",
      "Merging [3, 5] and [1, 8]: 1 is taken first while 3 and 5 are left, which adds 2.",
      "The total is 4.",
    ],
    time: "The same recurrence as merge sort, T(n) = 2T(n/2) + O(n). Comparing all pairs would take O(n²).",
    space: "The merge needs an auxiliary array of n values.",
    correctness: [
      [
        "Divide and conquer",
        "Every pair lies in one half or across both, so the three counts cover each pair exactly once. Sorting a half changes no inversions across the halves.",
      ],
    ],
    mistakes: [
      "Counting ties by taking from the right half when values are equal",
      "Adding 1 per value taken from the right instead of the number of values left",
    ],
    edgeCases: [
      "A sorted array has 0 inversions",
      "A reversed array with distinct values has n(n − 1)/2, which can overflow 32-bit integers",
    ],
    applications: [
      "Comparing two rankings (Kendall tau distance)",
      "Predicting the cost of insertion sort",
    ],
  },
  "maximum-subarray": {
    problem: "Find the contiguous part of an array with the largest sum.",
    intuition:
      "The best part lies entirely in the left half, entirely in the right half, or crosses the middle. A crossing part is a best ending of the left half joined with a best beginning of the right half.",
    input:
      "A nonempty array. If all numbers are negative, the answer is the largest one, because the part cannot be empty.",
    strategy:
      "Solve both halves recursively, find the best crossing part by scanning outwards from the middle, and return the best of the three.",
    example: [
      "Take 4, −1, 2, 1.",
      "The best parts of the halves are [4] with sum 4 and [2, 1] with sum 3.",
      "Scanning left from the middle gives at most 3 (4 − 1), and scanning right gives 3 (2 + 1).",
      "The crossing sum 6 wins.",
    ],
    time: "T(n) = 2T(n/2) + O(n) gives O(n log n). Kadane's algorithm solves the problem in O(n) with a single scan; this version is shown because it illustrates divide and conquer.",
    space: "Only the recursion stack, which is O(log n) deep.",
    correctness: [
      [
        "Case analysis",
        "Every contiguous part falls into one of the three cases. A crossing part must contain both middle values, so its two sides can be optimized independently.",
      ],
    ],
    mistakes: [
      "Starting the best sum at 0, which is wrong when all numbers are negative",
      "Scanning the crossing part from the outer ends in place of the middle",
    ],
    edgeCases: ["A single value", "All values negative", "Several parts can share the largest sum"],
    applications: [
      "The best period to hold a stock, using daily changes",
      "Finding bright regions in images",
      "Finding notable segments in biological sequences",
    ],
  },
} as const satisfies Record<string, AlgorithmContent>;
