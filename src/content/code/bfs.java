import java.util.*;

class BreadthFirstSearch {
    /** Distance in edges from source to every reachable vertex. */
    static Map<String, Integer> bfs(Map<String, List<String>> graph, String source) {
        Map<String, Integer> distance = new LinkedHashMap<>();
        Queue<String> queue = new ArrayDeque<>();
        distance.put(source, 0);
        queue.add(source);
        while (!queue.isEmpty()) {
            String u = queue.remove();
            for (String v : graph.get(u)) {
                if (!distance.containsKey(v)) {
                    distance.put(v, distance.get(u) + 1);
                    queue.add(v);
                }
            }
        }
        return distance;
    }
}
