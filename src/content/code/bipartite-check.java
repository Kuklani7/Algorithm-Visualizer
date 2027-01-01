import java.util.*;

class BipartiteCheck {
    /** Color 1 or 2 for every vertex, or null if the graph is not bipartite. */
    static int[] coloring(List<List<Integer>> graph) {
        int[] color = new int[graph.size()];
        for (int start = 0; start < graph.size(); start++) {
            if (color[start] != 0) continue;
            color[start] = 1;
            Queue<Integer> queue = new ArrayDeque<>(List.of(start));
            while (!queue.isEmpty()) {
                int u = queue.remove();
                for (int v : graph.get(u)) {
                    if (color[v] == 0) {
                        color[v] = 3 - color[u];
                        queue.add(v);
                    } else if (color[v] == color[u]) {
                        return null;
                    }
                }
            }
        }
        return color;
    }
}
