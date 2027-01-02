#include <algorithm>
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
std::vector<Edge> kruskal(int vertices, std::vector<Edge> edges) {
    std::vector<int> parent(vertices);
    std::iota(parent.begin(), parent.end(), 0);
    std::sort(edges.begin(), edges.end(),
              [](const Edge& a, const Edge& b) { return a.weight < b.weight; });
    std::vector<Edge> forest;
    for (const Edge& edge : edges) {
        int a = find(parent, edge.from), b = find(parent, edge.to);
        if (a == b) continue;
        parent[a] = b;
        forest.push_back(edge);
    }
    return forest;
}
