class UnionFind {
    private final int[] parent;
    private final int[] rank;
    private int components;

    UnionFind(int n) {
        parent = new int[n];
        rank = new int[n];
        components = n;
        for (int i = 0; i < n; i++) parent[i] = i;
    }

    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]); // Path compression.
        return parent[x];
    }

    /** Merges two sets. Returns false if they were already the same. */
    boolean union(int x, int y) {
        int a = find(x);
        int b = find(y);
        if (a == b) return false;
        if (rank[a] < rank[b]) {
            int root = a;
            a = b;
            b = root;
        }
        parent[b] = a;
        if (rank[a] == rank[b]) rank[a]++;
        components--;
        return true;
    }

    int components() {
        return components;
    }
}
