#include <climits>
#include <optional>
#include <vector>

struct Edge {
    int from, to, weight;
};

/** Distances from source, or nothing if a negative cycle can be reached. */
std::optional<std::vector<long long>> bellman_ford(int vertices, const std::vector<Edge>& edges,
                                                   int source) {
    std::vector<long long> distance(vertices, LLONG_MAX);
    distance[source] = 0;
    for (int round = 1; round <= vertices; round++) {
        bool changed = false;
        for (auto [u, v, weight] : edges) {
            if (distance[u] != LLONG_MAX && distance[u] + weight < distance[v]) {
                distance[v] = distance[u] + weight;
                changed = true;
            }
        }
        if (!changed) return distance;
    }
    return std::nullopt;  // Still improving after V rounds.
}
