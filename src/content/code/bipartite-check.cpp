#include <optional>
#include <queue>
#include <vector>

/** Side 0 or 1 for every vertex, or nothing if there is an odd cycle. */
std::optional<std::vector<int>> two_coloring(const std::vector<std::vector<int>>& graph) {
    std::vector<int> color(graph.size(), -1);
    for (size_t start = 0; start < graph.size(); start++) {
        if (color[start] != -1) continue;
        std::queue<int> queue;
        color[start] = 0;
        queue.push(start);
        while (!queue.empty()) {
            int u = queue.front();
            queue.pop();
            for (int v : graph[u]) {
                if (color[v] == color[u]) return std::nullopt;
                if (color[v] == -1) {
                    color[v] = 1 - color[u];
                    queue.push(v);
                }
            }
        }
    }
    return color;
}
