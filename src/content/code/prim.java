import java.util.*;

class Prim {
    record Edge(int from, int to, int weight) {}

    /** graph.get(u) lists the edges leaving u in a connected undirected graph. */
    static List<Edge> spanningTree(List<List<Edge>> graph) {
        boolean[] inTree = new boolean[graph.size()];
        PriorityQueue<Edge> queue = new PriorityQueue<>(Comparator.comparingInt(Edge::weight));
        List<Edge> tree = new ArrayList<>();
        inTree[0] = true;
        queue.addAll(graph.get(0));
        while (!queue.isEmpty() && tree.size() < graph.size() - 1) {
            Edge edge = queue.remove();
            if (inTree[edge.to()]) continue;
            inTree[edge.to()] = true;
            tree.add(edge);
            for (Edge next : graph.get(edge.to())) {
                if (!inTree[next.to()]) queue.add(next);
            }
        }
        return tree;
    }
}
