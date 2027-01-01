import java.util.*;

class BidirectionalSearch {
    /** Fewest edges between two vertices of an undirected graph, or -1. */
    static int distance(Map<String, List<String>> graph, String source, String target) {
        if (source.equals(target)) return 0;
        Map<String, Integer> near = new HashMap<>(Map.of(source, 0));
        Map<String, Integer> far = new HashMap<>(Map.of(target, 0));
        List<String> nearFrontier = List.of(source);
        List<String> farFrontier = List.of(target);

        while (!nearFrontier.isEmpty() && !farFrontier.isEmpty()) {
            // Expanding the smaller frontier keeps both searches small.
            if (nearFrontier.size() > farFrontier.size()) {
                Map<String, Integer> distances = near;
                near = far;
                far = distances;
                List<String> frontier = nearFrontier;
                nearFrontier = farFrontier;
                farFrontier = frontier;
            }
            int best = Integer.MAX_VALUE;
            List<String> next = new ArrayList<>();
            for (String u : nearFrontier) {
                for (String v : graph.get(u)) {
                    if (far.containsKey(v)) {
                        best = Math.min(best, near.get(u) + 1 + far.get(v));
                    }
                    if (near.putIfAbsent(v, near.get(u) + 1) == null) {
                        next.add(v);
                    }
                }
            }
            if (best != Integer.MAX_VALUE) return best;
            nearFrontier = next;
        }
        return -1;
    }
}
