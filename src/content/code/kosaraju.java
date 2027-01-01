import java.util.*;

class Kosaraju {
    /** Strongly connected components of a directed graph. */
    static List<List<Integer>> components(List<List<Integer>> graph) {
        int n = graph.size();
        List<Integer> finished = new ArrayList<>();
        boolean[] seen = new boolean[n];
        for (int u = 0; u < n; u++) {
            if (!seen[u]) visit(graph, u, seen, finished);
        }

        List<List<Integer>> transpose = new ArrayList<>();
        for (int u = 0; u < n; u++) transpose.add(new ArrayList<>());
        for (int u = 0; u < n; u++) {
            for (int v : graph.get(u)) transpose.get(v).add(u);
        }

        Arrays.fill(seen, false);
        List<List<Integer>> components = new ArrayList<>();
        for (int i = n - 1; i >= 0; i--) {
            int u = finished.get(i);
            if (seen[u]) continue;
            List<Integer> component = new ArrayList<>();
            visit(transpose, u, seen, component);
            components.add(component);
        }
        return components;
    }

    /** Adds every newly reached vertex to output when its call finishes. */
    private static void visit(List<List<Integer>> graph, int u, boolean[] seen, List<Integer> output) {
        seen[u] = true;
        for (int v : graph.get(u)) {
            if (!seen[v]) visit(graph, v, seen, output);
        }
        output.add(u);
    }
}
