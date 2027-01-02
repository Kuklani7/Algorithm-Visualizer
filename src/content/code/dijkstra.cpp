#include <climits>
#include <functional>
#include <queue>
#include <vector>

struct Edge {
    int to, weight;
};

/** Distances for nonnegative weights, LLONG_MAX for unreachable vertices. */
std::vector<long long> dijkstra(const std::vector<std::vector<Edge>>& graph, int source) {
    using Entry = std::pair<long long, int>;  // Distance, vertex.
    std::vector<long long> distance(graph.size(), LLONG_MAX);
    std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> queue;
    distance[source] = 0;
    queue.push({0, source});
    while (!queue.empty()) {
        auto [d, u] = queue.top();
        queue.pop();
        if (d > distance[u]) continue;  // Stale entry.
        for (auto [v, weight] : graph[u]) {
            if (d + weight < distance[v]) {
                distance[v] = d + weight;
                queue.push({distance[v], v});
            }
        }
    }
    return distance;
}
