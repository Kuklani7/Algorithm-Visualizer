import java.util.*;

class Dijkstra {
    record Edge(int to, int weight) {}
    record Entry(long distance, int vertex) {}

    /** Distances from source for nonnegative weights. Unreachable: Long.MAX_VALUE. */
    static long[] distances(List<List<Edge>> graph, int source) {
        long[] distance = new long[graph.size()];
        Arrays.fill(distance, Long.MAX_VALUE);
        distance[source] = 0;
        PriorityQueue<Entry> queue = new PriorityQueue<>(Comparator.comparingLong(Entry::distance));
        queue.add(new Entry(0, source));
        while (!queue.isEmpty()) {
            Entry entry = queue.remove();
            int u = entry.vertex();
            if (entry.distance() > distance[u]) continue; // Stale entry.
            for (Edge edge : graph.get(u)) {
                long candidate = entry.distance() + edge.weight();
                if (candidate < distance[edge.to()]) {
                    distance[edge.to()] = candidate;
                    queue.add(new Entry(candidate, edge.to()));
                }
            }
        }
        return distance;
    }
}
