import java.util.*;

class Tarjan {
    private final List<List<Integer>> graph;
    private final int[] index;
    private final int[] low;
    private final boolean[] onStack;
    private final Deque<Integer> stack = new ArrayDeque<>();
    private final List<List<Integer>> components = new ArrayList<>();
    private int next = 1; // 0 means "not visited".

    private Tarjan(List<List<Integer>> graph) {
        this.graph = graph;
        index = new int[graph.size()];
        low = new int[graph.size()];
        onStack = new boolean[graph.size()];
    }

    /** Strongly connected components of a directed graph. */
    static List<List<Integer>> components(List<List<Integer>> graph) {
        Tarjan search = new Tarjan(graph);
        for (int u = 0; u < graph.size(); u++) {
            if (search.index[u] == 0) search.visit(u);
        }
        return search.components;
    }

    private void visit(int u) {
        index[u] = low[u] = next++;
        stack.push(u);
        onStack[u] = true;
        for (int v : graph.get(u)) {
            if (index[v] == 0) {
                visit(v);
                low[u] = Math.min(low[u], low[v]);
            } else if (onStack[v]) {
                low[u] = Math.min(low[u], index[v]);
            }
        }
        if (low[u] == index[u]) {
            List<Integer> component = new ArrayList<>();
            int v;
            do {
                v = stack.pop();
                onStack[v] = false;
                component.add(v);
            } while (v != u);
            components.add(component);
        }
    }
}
