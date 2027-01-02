#include <vector>

using Graph = std::vector<std::vector<int>>;

/** Adds the vertices reachable from u in the order in which they finish. */
void visit(const Graph& graph, int u, std::vector<bool>& visited, std::vector<int>& finished) {
    visited[u] = true;
    for (int v : graph[u]) {
        if (!visited[v]) visit(graph, v, visited, finished);
    }
    finished.push_back(u);
}

/** Strongly connected components with two depth-first searches. */
std::vector<std::vector<int>> kosaraju(const Graph& graph) {
    int n = graph.size();
    std::vector<int> finished;
    std::vector<bool> visited(n);
    for (int u = 0; u < n; u++) {
        if (!visited[u]) visit(graph, u, visited, finished);
    }
    Graph reversed(n);
    for (int u = 0; u < n; u++) {
        for (int v : graph[u]) reversed[v].push_back(u);
    }
    std::vector<std::vector<int>> components;
    visited.assign(n, false);
    for (int i = n - 1; i >= 0; i--) {
        if (visited[finished[i]]) continue;
        components.emplace_back();
        visit(reversed, finished[i], visited, components.back());
    }
    return components;
}
