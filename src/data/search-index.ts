/**
 * Everything the command palette can find, as plain data. It is written to a file when the
 * app is built, so that searching does not load any algorithm.
 */
import { ALL_ENTRIES, CATEGORIES } from "@/algorithms/catalog";
import { PRESETS } from "@/compare/groups";
import { PROBLEMS } from "@/counterexamples/problems";
import { CHALLENGES } from "@/learning/challenges";
import { PATHS } from "@/learning/paths";
import { COMPLEXITY_TOPICS } from "./complexity-topics";
import type { SearchItem } from "./search-index-client";
import { DASHBOARD_LINK, FOOTER_LINKS, LEARN_LINKS, PAGE_LINKS, WORKSPACE_LINKS } from "./site";

const ALIASES: Readonly<Record<string, string>> = {
  bfs: "bfs",
  dfs: "dfs",
  prim: "mst minimum spanning tree",
  kruskal: "mst minimum spanning tree",
  boruvka: "mst minimum spanning tree",
  dijkstra: "sssp single source shortest path",
  "bellman-ford": "sssp single source shortest path negative",
  "dag-shortest-path": "sssp single source shortest path dag",
  "floyd-warshall": "apsp all pairs shortest paths",
  kosaraju: "scc strongly connected components",
  tarjan: "scc strongly connected components",
  "longest-common-subsequence": "lcs",
  "longest-increasing-subsequence": "lis",
  "union-find": "dsu disjoint set union",
  "binary-search-tree": "bst",
  "avl-tree": "bst balanced",
  "red-black-tree": "rbt bst balanced",
  "fenwick-tree": "bit binary indexed tree",
  "knuth-morris-pratt": "kmp",
  "edmonds-karp": "max flow min cut ford fulkerson",
};
const CATEGORY_TERMS: Readonly<Record<string, string>> = {
  "dynamic-programming": "dp dynamic programming",
};

export function buildSearchIndex(): SearchItem[] {
  return [
    ...ALL_ENTRIES.map((e) => ({
      kind: e.category === "data-structures" ? "Data structure" : "Algorithm",
      label: e.name,
      detail: CATEGORIES[e.category].name,
      href: e.href,
      terms: [e.shortName, e.subcategory, ALIASES[e.id], CATEGORY_TERMS[e.category]]
        .filter(Boolean)
        .join(" "),
    })),
    ...[...PAGE_LINKS, DASHBOARD_LINK, ...LEARN_LINKS, ...WORKSPACE_LINKS, ...FOOTER_LINKS]
      .filter((l, i, all) => all.findIndex((x) => x.href === l.href) === i)
      .map((l) => ({
        kind: "Page",
        label: l.label,
        detail: l.description ?? "",
        href: l.href,
      })),
    ...PRESETS.map((p) => ({
      kind: "Comparison",
      label: p.name,
      detail: "Side by side on the same input",
      href: `/compare?preset=${p.id}`,
      terms: "compare",
    })),
    ...CHALLENGES.map((c) => ({
      kind: "Challenge",
      label: c.title,
      detail: c.objective,
      href: `/challenges?id=${c.id}`,
      terms: c.category,
    })),
    ...PROBLEMS.map((p) => ({
      kind: "Counterexample",
      label: p.title,
      detail: p.question,
      href: `/counterexamples?problem=${p.id}`,
    })),
    ...PATHS.map((p) => ({
      kind: "Learning path",
      label: p.title,
      detail: p.description,
      href: `/learn/${p.id}`,
    })),
    ...COMPLEXITY_TOPICS.map((t) => ({
      kind: "Complexity",
      label: t.title,
      detail: t.summary,
      href: `/complexity#${t.id}`,
      terms: t.terms,
    })),
  ];
}
