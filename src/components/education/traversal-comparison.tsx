const ROWS = [
  ["Data structure", "FIFO queue", "Call stack or explicit stack"],
  ["Order", "Level by level", "One branch at a time"],
  ["Fewest-edge paths", "Yes", "Not guaranteed"],
  ["Time", "O(V + E)", "O(V + E)"],
  ["Auxiliary space", "O(V)", "O(V)"],
  ["Memory grows with", "Width of the widest level", "Length of the deepest path"],
  ["Choose it for", "Distances and nearby targets", "Cycles, ordering and structure"],
] as const;

/** Shown with both traversals. */
export function TraversalComparison() {
  return (
    <section className="border-t py-12">
      <h2 className="text-2xl font-semibold tracking-tight">How BFS and DFS differ</h2>
      <p className="mt-3 max-w-[68ch] leading-relaxed text-muted">
        Both visit the same reachable vertices in the same asymptotic time. What changes is the
        order, and that decides what each search can tell you about the graph.
      </p>
      <div
        className="mt-6 overflow-x-auto rounded-xl border"
        tabIndex={0}
        role="region"
        aria-label="BFS and DFS comparison"
      >
        <table className="w-full bg-surface text-left text-sm">
          <thead className="bg-raised">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                <span className="sr-only">Aspect</span>
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                BFS
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                DFS
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([aspect, bfs, dfs]) => (
              <tr key={aspect} className="border-t">
                <th scope="row" className="px-4 py-3 font-medium">
                  {aspect}
                </th>
                <td className="px-4 py-3 text-muted">{bfs}</td>
                <td className="px-4 py-3 text-muted">{dfs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
