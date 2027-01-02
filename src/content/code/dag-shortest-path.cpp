#include <algorithm>
#include <climits>
#include <stdexcept>
#include <vector>

struct Edge {
    int to, weight;
};

/** Distances in an acyclic graph, LLONG_MAX if unreachable. Weights may be negative. */
std::vector<long long> dag_shortest_paths(const std::vector<std::vector<Edge>>& graph, int source) {
    std::vector<int> incoming(graph.size()), order;
    for (const auto& edges : graph) {
        for (const Edge& edge : edges) incoming[edge.to]++;
    }
    for (size_t v = 0; v < graph.size(); v++) {
        if (incoming[v] == 0) order.push_back(v);
    }
    std::vector<long long> distance(graph.size(), LLONG_MAX);
    distance[source] = 0;
    for (size_t i = 0; i < order.size(); i++) {  // order grows while it is read.
        int u = order[i];
        for (auto [v, weight] : graph[u]) {
            if (distance[u] != LLONG_MAX) distance[v] = std::min(distance[v], distance[u] + weight);
            if (--incoming[v] == 0) order.push_back(v);
        }
    }
    if (order.size() < graph.size()) throw std::invalid_argument("The graph has a cycle");
    return distance;
}
