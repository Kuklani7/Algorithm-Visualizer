import java.util.*;

class CycleDetection {
    private enum State { WAITING, ACTIVE, FINISHED }

    static boolean hasDirectedCycle(List<List<Integer>> graph) {
        State[] state = new State[graph.size()];
        Arrays.fill(state, State.WAITING);
        for (int u = 0; u < graph.size(); u++) {
            if (state[u] == State.WAITING && closesCycle(graph, u, state)) return true;
        }
        return false;
    }

    private static boolean closesCycle(List<List<Integer>> graph, int u, State[] state) {
        state[u] = State.ACTIVE;
        for (int v : graph.get(u)) {
            if (state[v] == State.ACTIVE) return true;
            if (state[v] == State.WAITING && closesCycle(graph, v, state)) return true;
        }
        state[u] = State.FINISHED;
        return false;
    }

    /** Expects a simple graph without parallel edges. */
    static boolean hasUndirectedCycle(List<List<Integer>> graph) {
        boolean[] seen = new boolean[graph.size()];
        for (int u = 0; u < graph.size(); u++) {
            if (!seen[u] && closesCycle(graph, u, -1, seen)) return true;
        }
        return false;
    }

    private static boolean closesCycle(List<List<Integer>> graph, int u, int parent, boolean[] seen) {
        seen[u] = true;
        for (int v : graph.get(u)) {
            if (v == parent) continue;
            if (seen[v] || closesCycle(graph, v, u, seen)) return true;
        }
        return false;
    }
}
