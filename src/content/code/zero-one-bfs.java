import java.util.*;

class ZeroOneBfs {
    record Edge(int to, int weight) {}

    /** Distances from source when every weight is 0 or 1. Unreachable: Integer.MAX_VALUE. */
    static int[] distances(List<List<Edge>> graph, int source) {
        int[] distance = new int[graph.size()];
        Arrays.fill(distance, Integer.MAX_VALUE);
        distance[source] = 0;
        Deque<int[]> deque = new ArrayDeque<>();
        deque.add(new int[] {0, source});
        while (!deque.isEmpty()) {
            int[] entry = deque.removeFirst();
            int d = entry[0], u = entry[1];
            if (d > distance[u]) continue; // A better entry was processed earlier.
            for (Edge edge : graph.get(u)) {
                int candidate = d + edge.weight();
                if (candidate < distance[edge.to()]) {
                    distance[edge.to()] = candidate;
                    int[] next = {candidate, edge.to()};
                    if (edge.weight() == 0) deque.addFirst(next);
                    else deque.addLast(next);
                }
            }
        }
        return distance;
    }
}
