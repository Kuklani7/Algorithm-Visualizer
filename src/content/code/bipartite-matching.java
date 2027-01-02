import java.util.*;

class BipartiteMatching {
    private final List<List<Integer>> neighbors;
    private final int[] partner;

    private BipartiteMatching(List<List<Integer>> neighbors, int rightSize) {
        this.neighbors = neighbors;
        partner = new int[rightSize];
        Arrays.fill(partner, -1);
    }

    /** For each right vertex its left partner, or -1. neighbors.get(u) belongs to left vertex u. */
    static int[] match(List<List<Integer>> neighbors, int rightSize) {
        BipartiteMatching matching = new BipartiteMatching(neighbors, rightSize);
        for (int u = 0; u < neighbors.size(); u++) matching.findPartner(u, new boolean[rightSize]);
        return matching.partner;
    }

    private boolean findPartner(int u, boolean[] visited) {
        for (int v : neighbors.get(u)) {
            if (visited[v]) continue;
            visited[v] = true;
            // Take v if it is free, or if its current partner can move elsewhere.
            if (partner[v] == -1 || findPartner(partner[v], visited)) {
                partner[v] = u;
                return true;
            }
        }
        return false;
    }
}
