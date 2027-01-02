import java.util.*;

class DagShortestPath {
    record Edge(int to, int weight) {}

    /** Distances in an acyclic graph. Weights may be negative. Unreachable: Long.MAX_VALUE. */
    static long[] distances(List<List<Edge>> graph, int source) {
        int n = graph.size();
        int[] incoming = new int[n];
        for (List<Edge> edges : graph) for (Edge edge : edges) incoming[edge.to()]++;
        Deque<Integer> ready = new ArrayDeque<>();
        for (int v = 0; v < n; v++) if (incoming[v] == 0) ready.add(v);

        long[] distance = new long[n];
        Arrays.fill(distance, Long.MAX_VALUE);
        distance[source] = 0;
        int processed = 0;
        while (!ready.isEmpty()) { // Vertices leave this queue in topological order.
            int u = ready.remove();
            processed++;
            for (Edge edge : graph.get(u)) {
                if (distance[u] != Long.MAX_VALUE) {
                    distance[edge.to()] = Math.min(distance[edge.to()], distance[u] + edge.weight());
                }
                if (--incoming[edge.to()] == 0) ready.add(edge.to());
            }
        }
        if (processed < n) throw new IllegalArgumentException("The graph has a cycle");
        return distance;
    }
}
