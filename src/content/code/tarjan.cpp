#include <algorithm>
#include <vector>

/** Strongly connected components with one depth-first search. */
class Tarjan {
public:
    explicit Tarjan(const std::vector<std::vector<int>>& graph)
        : graph(graph), index(graph.size(), -1), low(graph.size()), on_stack(graph.size()) {
        for (size_t u = 0; u < graph.size(); u++) {
            if (index[u] == -1) visit(u);
        }
    }

    std::vector<std::vector<int>> components;

private:
    const std::vector<std::vector<int>>& graph;
    std::vector<int> index, low, stack;
    std::vector<bool> on_stack;
    int next = 0;

    void visit(int u) {
        index[u] = low[u] = next++;
        stack.push_back(u);
        on_stack[u] = true;
        for (int v : graph[u]) {
            if (index[v] == -1) {
                visit(v);
                low[u] = std::min(low[u], low[v]);
            } else if (on_stack[v]) {
                low[u] = std::min(low[u], index[v]);
            }
        }
        if (low[u] != index[u]) return;
        components.emplace_back();  // u is the root of a component.
        int v;
        do {
            v = stack.back();
            stack.pop_back();
            on_stack[v] = false;
            components.back().push_back(v);
        } while (v != u);
    }
};
