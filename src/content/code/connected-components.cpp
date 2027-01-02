#include <vector>

/** The component number of every vertex of an undirected graph. */
std::vector<int> connected_components(const std::vector<std::vector<int>>& graph) {
    std::vector<int> component(graph.size(), -1);
    int count = 0;
    for (size_t start = 0; start < graph.size(); start++) {
        if (component[start] != -1) continue;
        std::vector<int> stack{static_cast<int>(start)};
        component[start] = count;
        while (!stack.empty()) {
            int u = stack.back();
            stack.pop_back();
            for (int v : graph[u]) {
                if (component[v] == -1) {
                    component[v] = count;
                    stack.push_back(v);
                }
            }
        }
        count++;
    }
    return component;
}
