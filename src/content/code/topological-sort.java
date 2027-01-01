import java.util.*;

class TopologicalSort {
    /** A topological order, or an empty Optional if the graph has a cycle. */
    static Optional<List<Integer>> order(List<List<Integer>> graph) {
        int[] inDegree = new int[graph.size()];
        for (List<Integer> neighbors : graph) {
            for (int v : neighbors) inDegree[v]++;
        }
        Queue<Integer> ready = new ArrayDeque<>();
        for (int u = 0; u < graph.size(); u++) {
            if (inDegree[u] == 0) ready.add(u);
        }
        List<Integer> order = new ArrayList<>();
        while (!ready.isEmpty()) {
            int u = ready.remove();
            order.add(u);
            for (int v : graph.get(u)) {
                if (--inDegree[v] == 0) ready.add(v);
            }
        }
        return order.size() == graph.size() ? Optional.of(order) : Optional.empty();
    }
}
