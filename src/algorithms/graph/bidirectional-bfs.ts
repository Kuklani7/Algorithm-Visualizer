import { GraphTrace, graphField, tracePath } from "@/algorithms/shared/graph-trace";
import { ENDPOINT_EXAMPLE } from "@/data/default-graph";
import { defineAlgorithm } from "@/engine/execute";
import type { VertexId } from "@/types/graph";
import { buildAdjacencyList, type AdjacencyList } from "@/utils/graph";
import { endpointsIssue } from "./traversal";

interface Side {
  readonly name: string;
  readonly tone: "g0" | "g1";
  readonly adjacency: AdjacencyList;
  readonly dist: Map<VertexId, number>;
  readonly parent: Map<VertexId, VertexId>;
  frontier: VertexId[];
}

export const bidirectionalBfs = defineAlgorithm({
  pseudocode: [
    "BIDIRECTIONAL-BFS(G, s, t)",
    "  S ← {s}; T ← {t}; best ← ∞",
    "  while both frontiers are nonempty",
    "    expand the smaller frontier by one full level:",
    "      for each edge (u, v) leaving it",
    "        if the other side knows v",
    "          best ← min(best, dS + 1 + dT)",
    "        if v is new to this side: add v",
    "    if best < ∞: join the two half paths",
    "  return no path",
  ],
  legend: [
    ["idle", "Unvisited"],
    ["g0", "Source side"],
    ["g1", "Destination side"],
    ["current", "Being expanded"],
    ["compare", "Active edge"],
    ["path", "Shortest path"],
  ],
  fields: { graph: graphField(ENDPOINT_EXAMPLE, { needsSource: true, needsTarget: true }) },
  check: ({ graph }) => endpointsIssue(graph),
  run({ graph: input }, recorder) {
    const source = input.source ?? "";
    const target = input.target ?? "";
    const t = new GraphTrace(input, recorder);
    const side = (
      name: string,
      tone: Side["tone"],
      adjacency: AdjacencyList,
      start: VertexId,
    ): Side => ({
      name,
      tone,
      adjacency,
      dist: new Map([[start, 0]]),
      parent: new Map(),
      frontier: [start],
    });
    const S = side("source", "g0", t.adjacency, source);
    // The destination side walks edges backwards, which matters in directed graphs.
    const T = side("destination", "g1", buildAdjacencyList(input.graph, true), target);
    let best = Infinity;
    let meeting: VertexId | null = null;
    const step = (details: Parameters<GraphTrace["step"]>[0]) =>
      t.step({
        ...details,
        counters: {
          "vertices discovered": S.dist.size + T.dist.size,
          best: best === Infinity ? 0 : best,
        },
        views: [
          t.sequence("Source frontier", S.frontier),
          t.sequence("Destination frontier", T.frontier),
        ],
      });

    t.paint(target, "g1");
    t.paint(source, "g0");
    t.note(target, "t 0");
    t.note(source, "s 0");
    if (source === target) {
      best = 0;
      t.showPath([source]);
      step({
        op: "Finished",
        lines: [2],
        text: "The source is the destination, so the path has no edges.",
        result: `${t.name(source)}, 0 edges`,
      });
      return { distance: 0, path: [source] };
    }
    step({
      op: "Initialize",
      lines: [1, 2],
      text: `One search starts at ${t.name(source)} and another at ${t.name(target)}.`,
    });

    while (S.frontier.length > 0 && T.frontier.length > 0 && !meeting) {
      const [near, far] = S.frontier.length <= T.frontier.length ? [S, T] : [T, S];
      step({
        op: "Choose side",
        lines: [3, 4],
        text: `The ${near.name} frontier has ${near.frontier.length} ${near.frontier.length === 1 ? "vertex" : "vertices"} against ${far.frontier.length}, so it is expanded.`,
      });
      const next: VertexId[] = [];
      for (const u of near.frontier) {
        const depth = near.dist.get(u) ?? 0;
        t.paint(u, "current");
        for (const { vertex: v, edge } of near.adjacency.get(u) ?? []) {
          const other = far.dist.get(v);
          const vars = { u: t.name(u), v: t.name(v) };
          const isNew = !near.dist.has(v);
          if (isNew) {
            near.dist.set(v, depth + 1);
            near.parent.set(v, u);
            next.push(v);
          }
          if (other !== undefined && depth + 1 + other < best) {
            best = depth + 1 + other;
            meeting = v;
            step({
              op: "Frontiers meet",
              lines: [5, 6, 7],
              text: `${t.name(v)} is known to both sides. Together they form a path of ${best} ${best === 1 ? "edge" : "edges"}. The rest of this level is still checked for a shorter one.`,
              formula: `${depth} + 1 + ${other} = ${best}`,
              vars,
              active: edge,
            });
          } else if (isNew) {
            t.paint(v, near.tone);
            t.note(v, `${near === S ? "s" : "t"} ${depth + 1}`);
            t.paintEdge(edge, near.tone);
            step({
              op: "Discover",
              lines: [5, 8],
              text: `The ${near.name} side discovers ${t.name(v)} at distance ${depth + 1}.`,
              vars,
              active: edge,
            });
          }
        }
        t.paint(u, near.tone);
      }
      near.frontier = next;
    }

    if (!meeting) {
      step({
        op: "Finished",
        lines: [10],
        text: "One side ran out of vertices before meeting the other, so the endpoints are not connected.",
        result: "No path exists",
      });
      return { distance: null, path: null };
    }
    const first = tracePath(S.parent, source, meeting) ?? [];
    const second = tracePath(T.parent, target, meeting) ?? [];
    const path = [...first, ...second.reverse().slice(1)];
    const shown = t.showPath(path);
    step({
      op: "Finished",
      lines: [9],
      text: `All shorter lengths were already ruled out by earlier levels, so joining the halves at ${t.name(meeting)} gives a shortest path.`,
      result: `${shown}, ${best} ${best === 1 ? "edge" : "edges"}`,
    });
    return { distance: best, path };
  },
});
