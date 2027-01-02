import java.util.*;

class EdmondsKarp {
    /** Maximum flow for a matrix of capacities, which is not changed. */
    static int maximumFlow(int[][] capacity, int source, int sink) {
        int n = capacity.length;
        int[][] residual = new int[n][];
        for (int v = 0; v < n; v++) residual[v] = capacity[v].clone();

        int flow = 0;
        while (true) {
            int[] previous = new int[n];
            Arrays.fill(previous, -1);
            previous[source] = source;
            Queue<Integer> queue = new ArrayDeque<>(List.of(source));
            while (!queue.isEmpty() && previous[sink] == -1) {
                int u = queue.remove();
                for (int v = 0; v < n; v++) {
                    if (previous[v] == -1 && residual[u][v] > 0) {
                        previous[v] = u;
                        queue.add(v);
                    }
                }
            }
            if (previous[sink] == -1) return flow;

            int bottleneck = Integer.MAX_VALUE;
            for (int v = sink; v != source; v = previous[v]) {
                bottleneck = Math.min(bottleneck, residual[previous[v]][v]);
            }
            for (int v = sink; v != source; v = previous[v]) {
                residual[previous[v]][v] -= bottleneck;
                residual[v][previous[v]] += bottleneck; // This much can be taken back later.
            }
            flow += bottleneck;
        }
    }
}
