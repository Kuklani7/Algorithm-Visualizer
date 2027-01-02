#include <numeric>
#include <vector>

struct Edge {
    int from, to, weight;
};

int find(std::vector<int>& parent, int v) {
    while (parent[v] != v) v = parent[v] = parent[parent[v]];
    return v;
}

/** The edges of a minimum spanning forest. */
std::vector<Edge> boruvka(int vertices, const std::vector<Edge>& edges) {
    std::vector<int> parent(vertices);
    std::iota(parent.begin(), parent.end(), 0);
    std::vector<Edge> forest;
    while (true) {
        std::vector<const Edge*> cheapest(vertices, nullptr);
        bool found = false;
        for (const Edge& edge : edges) {
            int a = find(parent, edge.from), b = find(parent, edge.to);
            if (a == b) continue;
            found = true;
            for (int root : {a, b}) {
                // Strictly less: among equal weights the first edge wins everywhere.
                if (!cheapest[root] || edge.weight < cheapest[root]->weight) cheapest[root] = &edge;
            }
        }
        if (!found) return forest;
        for (const Edge* edge : cheapest) {
            if (!edge) continue;
            int a = find(parent, edge->from), b = find(parent, edge->to);
            if (a == b) continue;  // Both ends chose this edge.
            parent[a] = b;
            forest.push_back(*edge);
        }
    }
}
