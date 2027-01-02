import java.util.*;

class Boruvka {
    record Edge(int from, int to, int weight) {}

    /** The edges of a minimum spanning forest. */
    static List<Edge> spanningForest(int vertices, List<Edge> edges) {
        int[] parent = new int[vertices];
        for (int v = 0; v < vertices; v++) parent[v] = v;
        List<Edge> forest = new ArrayList<>();
        while (true) {
            // For each component, the index of its cheapest outgoing edge.
            Integer[] cheapest = new Integer[vertices];
            boolean found = false;
            for (int i = 0; i < edges.size(); i++) {
                int a = find(parent, edges.get(i).from());
                int b = find(parent, edges.get(i).to());
                if (a == b) continue;
                found = true;
                // Strictly less: among equal weights the first edge wins everywhere.
                int weight = edges.get(i).weight();
                if (cheapest[a] == null || weight < edges.get(cheapest[a]).weight()) cheapest[a] = i;
                if (cheapest[b] == null || weight < edges.get(cheapest[b]).weight()) cheapest[b] = i;
            }
            if (!found) return forest;
            for (Integer i : cheapest) {
                if (i == null) continue;
                int a = find(parent, edges.get(i).from());
                int b = find(parent, edges.get(i).to());
                if (a != b) { // Both ends may have chosen this edge.
                    parent[a] = b;
                    forest.add(edges.get(i));
                }
            }
        }
    }

    private static int find(int[] parent, int v) {
        while (parent[v] != v) {
            parent[v] = parent[parent[v]];
            v = parent[v];
        }
        return v;
    }
}
