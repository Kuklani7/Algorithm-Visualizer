import java.util.*;

class ConnectedComponents {
    /** Component number of every vertex of an undirected graph, starting at 0. */
    static int[] components(List<List<Integer>> graph) {
        int[] component = new int[graph.size()];
        Arrays.fill(component, -1);
        int count = 0;
        for (int start = 0; start < graph.size(); start++) {
            if (component[start] != -1) continue;
            component[start] = count;
            Queue<Integer> queue = new ArrayDeque<>(List.of(start));
            while (!queue.isEmpty()) {
                for (int v : graph.get(queue.remove())) {
                    if (component[v] == -1) {
                        component[v] = count;
                        queue.add(v);
                    }
                }
            }
            count++;
        }
        return component;
    }
}
