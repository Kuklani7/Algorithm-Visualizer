/** The areas that practice is grouped by, for challenges, predictions and manual runs. */
import { getEntry, type AlgorithmId } from "@/algorithms/catalog";

export const AREAS = [
  "Traversal",
  "Shortest paths",
  "Spanning trees",
  "Network flow",
  "Sorting",
  "Searching",
  "Dynamic programming",
  "Greedy",
  "Strings",
  "Backtracking",
  "Data structures",
  "Complexity",
  "Counterexamples",
] as const;
export type Area = (typeof AREAS)[number];

export function areaOf(id: AlgorithmId): Area {
  const { category, subcategory } = getEntry(id);
  switch (category) {
    case "graphs":
      return /shortest/i.test(subcategory)
        ? "Shortest paths"
        : /spanning/i.test(subcategory)
          ? "Spanning trees"
          : /flow/i.test(subcategory)
            ? "Network flow"
            : "Traversal";
    case "sorting":
      return "Sorting";
    case "searching":
    case "divide-and-conquer":
      return "Searching";
    case "dynamic-programming":
      return "Dynamic programming";
    case "greedy":
      return "Greedy";
    case "strings":
      return "Strings";
    case "backtracking":
      return "Backtracking";
    case "data-structures":
      return "Data structures";
  }
}
