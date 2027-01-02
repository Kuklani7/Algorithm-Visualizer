#include <climits>
#include <deque>
#include <vector>

struct Edge {
    int to, weight;  // The weight is 0 or 1.
};

/** Shortest distances, INT_MAX for unreachable vertices. */
std::vector<int> zero_one_bfs(const std::vector<std::vector<Edge>>& graph, int source) {
    std::vector<int> distance(graph.size(), INT_MAX);
    std::deque<int> deque{source};
    distance[source] = 0;
    while (!deque.empty()) {
        int u = deque.front();
        deque.pop_front();
        for (auto [v, weight] : graph[u]) {
            if (distance[u] + weight < distance[v]) {
                distance[v] = distance[u] + weight;
                if (weight == 0) deque.push_front(v);
                else deque.push_back(v);
            }
        }
    }
    return distance;
}
