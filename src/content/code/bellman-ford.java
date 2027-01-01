import java.util.*;

class BellmanFord {
    record Edge(int from, int to, int weight) {}

    static final long INFINITY = Long.MAX_VALUE;

    /** Distances from source, or null if a negative cycle is reachable. */
    static long[] distances(int vertices, List<Edge> edges, int source) {
        long[] distance = new long[vertices];
        Arrays.fill(distance, INFINITY);
        distance[source] = 0;
        for (int round = 1; round < vertices; round++) {
            if (!relaxAll(edges, distance)) return distance;
        }
        // One more improvement means that a cycle keeps lowering the distances.
        return relaxAll(edges, distance) ? null : distance;
    }

    private static boolean relaxAll(List<Edge> edges, long[] distance) {
        boolean changed = false;
        for (Edge edge : edges) {
            if (distance[edge.from()] == INFINITY) continue;
            long candidate = distance[edge.from()] + edge.weight();
            if (candidate < distance[edge.to()]) {
                distance[edge.to()] = candidate;
                changed = true;
            }
        }
        return changed;
    }
}
