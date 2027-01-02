#include <numeric>
#include <utility>
#include <vector>

class UnionFind {
public:
    explicit UnionFind(int n) : components(n), parent(n), rank(n) {
        std::iota(parent.begin(), parent.end(), 0);
    }

    int components;

    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);  // Path compression.
        return parent[x];
    }

    /** Merges two sets. Returns false if they were already the same. */
    bool unite(int x, int y) {
        int a = find(x), b = find(y);
        if (a == b) return false;
        if (rank[a] < rank[b]) std::swap(a, b);
        parent[b] = a;
        if (rank[a] == rank[b]) rank[a]++;
        components--;
        return true;
    }

private:
    std::vector<int> parent, rank;
};
