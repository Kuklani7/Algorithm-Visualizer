import java.util.*;

class DepthFirstSearch {
    /** Vertices reachable from source, in the order they are discovered. */
    static Set<String> dfs(Map<String, List<String>> graph, String source) {
        Set<String> discovered = new LinkedHashSet<>();
        visit(graph, source, discovered);
        return discovered;
    }

    private static void visit(Map<String, List<String>> graph, String u, Set<String> discovered) {
        discovered.add(u);
        for (String v : graph.get(u)) {
            if (!discovered.contains(v)) {
                visit(graph, v, discovered);
            }
        }
    }
}
