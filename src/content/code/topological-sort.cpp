#include <optional>
#include <vector>

/** Kahn's algorithm. Returns nothing if the graph has a cycle. */
std::optional<std::vector<int>> topological_sort(const std::vector<std::vector<int>>& graph) {
    std::vector<int> incoming(graph.size()), order;
    for (const auto& neighbors : graph) {
        for (int v : neighbors) incoming[v]++;
    }
    for (size_t v = 0; v < graph.size(); v++) {
        if (incoming[v] == 0) order.push_back(v);
    }
    for (size_t i = 0; i < order.size(); i++) {  // order grows while it is read.
        for (int v : graph[order[i]]) {
            if (--incoming[v] == 0) order.push_back(v);
        }
    }
    if (order.size() < graph.size()) return std::nullopt;
    return order;
}
