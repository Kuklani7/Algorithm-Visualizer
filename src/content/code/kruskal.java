import java.util.*;

class Kruskal {
    record Edge(int from, int to, int weight) {}

    /** The edges of a minimum spanning forest. */
    static List<Edge> spanningForest(int vertices, List<Edge> edges) {
        int[] parent = new int[vertices];
        for (int v = 0; v < vertices; v++) parent[v] = v;
        List<Edge> sorted = new ArrayList<>(edges);
        sorted.sort(Comparator.comparingInt(Edge::weight));

        List<Edge> forest = new ArrayList<>();
        for (Edge edge : sorted) {
            int a = find(parent, edge.from());
            int b = find(parent, edge.to());
            if (a != b) {
                parent[a] = b;
                forest.add(edge);
            }
        }
        return forest;
    }

    private static int find(int[] parent, int v) {
        while (parent[v] != v) {
            parent[v] = parent[parent[v]];
            v = parent[v];
        }
        return v;
    }
}
