import type { AlgorithmId } from "@/algorithms/catalog";

export interface ComplexityTopic {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly terms: string;
  readonly text: readonly string[];
  /** Algorithms of the app that show it, and what to look at there. */
  readonly examples: readonly (readonly [AlgorithmId, string])[];
}

export const COMPLEXITY_TOPICS: readonly ComplexityTopic[] = [
  {
    id: "big-o",
    title: "Big O, an upper bound",
    summary: "f grows at most as fast as g.",
    terms: "asymptotic notation upper bound",
    text: [
      "f(n) is O(g(n)) when there are constants c > 0 and n₀ so that f(n) ≤ c · g(n) for every n ≥ n₀. The constants hide machine speed and small inputs, which is the point: what is left depends on the algorithm alone.",
      "An upper bound may be loose. Binary search is O(n) as well as O(log n). When people state a running time, they usually mean the smallest bound they can prove.",
    ],
    examples: [
      ["binary-search", "At most ⌊log₂ n⌋ + 1 comparisons for every input."],
      ["bubble-sort", "At most n(n − 1)/2 comparisons, so O(n²)."],
    ],
  },
  {
    id: "big-omega",
    title: "Big Omega, a lower bound",
    summary: "f grows at least as fast as g.",
    terms: "asymptotic notation lower bound",
    text: [
      "f(n) is Ω(g(n)) when f(n) ≥ c · g(n) for some c > 0 and every large n.",
      "Lower bounds also hold for whole problems. Every sort that only compares elements needs Ω(n log n) comparisons in the worst case, because it has to tell n! orders apart, and log₂(n!) grows like n log n.",
    ],
    examples: [
      ["merge-sort", "Reaches the lower bound for comparison sorts."],
      ["counting-sort", "Does not compare elements, so that bound does not apply to it."],
    ],
  },
  {
    id: "big-theta",
    title: "Big Theta, a tight bound",
    summary: "f grows exactly as fast as g, up to a constant factor.",
    terms: "asymptotic notation tight bound",
    text: [
      "f(n) is Θ(g(n)) when it is both O(g(n)) and Ω(g(n)).",
      "Bounds and cases are different things. The best, average and worst case each have their own running time as a function of n, and each of them can have an upper, a lower and a tight bound.",
    ],
    examples: [
      ["selection-sort", "Always makes n(n − 1)/2 comparisons, so every case is Θ(n²)."],
      ["insertion-sort", "The best case is Θ(n) and the worst case is Θ(n²)."],
    ],
  },
  {
    id: "amortized",
    title: "Amortized cost",
    summary: "The average cost of an operation over any long sequence.",
    terms: "amortised aggregate potential",
    text: [
      "Some operations are occasionally expensive, but only after many cheap ones. Amortized analysis spreads the cost over the whole sequence. Unlike an average case, it makes no assumption about the input.",
      "A table that doubles when it is full moves all its entries. Between two such moves, at least as many entries were inserted as are moved, so each insertion pays for a constant number of moves.",
    ],
    examples: [
      ["union-find", "With both optimizations, a sequence of m operations costs O(m · α(n))."],
      ["hash-table", "Growing the table is rare enough that insertion stays constant on average."],
      ["knuth-morris-pratt", "The inner loop can only undo matches that were made before."],
    ],
  },
  {
    id: "recurrences",
    title: "Recurrence relations",
    summary: "The running time of a recursion in terms of smaller inputs.",
    terms: "recursion tree substitution",
    text: [
      "A recursive algorithm gives an equation: the cost for n is the cost of its calls plus the work between them. Merge sort makes two calls on half the input and merges in linear time, so T(n) = 2T(n/2) + n.",
      "To solve it, draw the recursion tree and add up the levels. Merge sort has about log₂ n levels with total work n on each of them, which gives n log n.",
    ],
    examples: [
      ["merge-sort", "T(n) = 2T(n/2) + n, so n log n."],
      ["binary-search", "T(n) = T(n/2) + 1, so log n."],
      [
        "fibonacci",
        "The naive recursion has T(n) = T(n − 1) + T(n − 2) + 1, which is exponential.",
      ],
    ],
  },
  {
    id: "master-theorem",
    title: "Master theorem",
    summary: "Solves T(n) = a · T(n/b) + f(n) by comparing f with n^(log_b a).",
    terms: "divide and conquer recurrence",
    text: [
      "Let T(n) = a · T(n/b) + f(n) with a ≥ 1 and b > 1. The value n^(log_b a) is the number of leaves of the recursion tree.",
      "If f(n) is smaller by a power of n, the leaves dominate and T(n) is Θ(n^(log_b a)). If both are of the same order, every level costs the same and a factor log n appears. If f(n) is larger by a power of n and does not grow too irregularly, the root dominates and T(n) is Θ(f(n)).",
      "There are gaps between the cases. With f(n) = n / log n and a = b = 2, for example, this form of the theorem says nothing.",
    ],
    examples: [
      ["merge-sort", "a = 2, b = 2, f(n) = n: both are n, so n log n."],
      ["binary-search", "a = 1, b = 2, f(n) = 1: both are 1, so log n."],
      [
        "maximum-subarray",
        "The version with two halves and a linear crossing step is like merge sort.",
      ],
    ],
  },
  {
    id: "time-and-space",
    title: "Time against space",
    summary: "Remembering results saves work, and recomputing them saves memory.",
    terms: "tradeoff memory auxiliary",
    text: [
      "Auxiliary space is what an algorithm needs besides its input. The call stack counts, and it is easy to forget.",
      "Often one resource can be exchanged for the other. A dynamic programming table can be reduced to one row if only the value is needed, but then the solution can no longer be read from it.",
    ],
    examples: [
      [
        "fibonacci",
        "From exponential time to linear time by storing n values, and two are enough.",
      ],
      [
        "longest-common-subsequence",
        "One row gives the length, the full table also gives the sequence.",
      ],
      ["counting-sort", "Uses memory for every possible key in order to avoid comparisons."],
      ["heap-sort", "As fast as merge sort in order of growth, without a second array."],
    ],
  },
];
