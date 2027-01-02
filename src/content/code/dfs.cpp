#include <vector>

void visit(const std::vector<std::vector<int>>& graph, int u, std::vector<bool>& discovered,
           std::vector<int>& order) {
    discovered[u] = true;
    order.push_back(u);
    for (int v : graph[u]) {
        if (!discovered[v]) visit(graph, v, discovered, order);
    }
}

/** The vertices reachable from source, in the order of their discovery. */
std::vector<int> dfs(const std::vector<std::vector<int>>& graph, int source) {
    std::vector<bool> discovered(graph.size());
    std::vector<int> order;
    visit(graph, source, discovered, order);
    return order;
}
