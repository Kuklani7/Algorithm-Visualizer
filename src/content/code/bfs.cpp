#include <queue>
#include <vector>

/** Distance in edges from source to every vertex, or -1. */
std::vector<int> bfs(const std::vector<std::vector<int>>& graph, int source) {
    std::vector<int> distance(graph.size(), -1);
    std::queue<int> queue;
    distance[source] = 0;
    queue.push(source);
    while (!queue.empty()) {
        int u = queue.front();
        queue.pop();
        for (int v : graph[u]) {
            if (distance[v] == -1) {
                distance[v] = distance[u] + 1;
                queue.push(v);
            }
        }
    }
    return distance;
}
