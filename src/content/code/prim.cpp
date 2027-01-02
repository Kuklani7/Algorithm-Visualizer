#include <queue>
#include <vector>

struct Edge {
    int from, to, weight;
};

/** Minimum spanning tree of a connected graph. graph[u] holds the edges that leave u. */
std::vector<Edge> prim(const std::vector<std::vector<Edge>>& graph) {
    auto heavier = [](const Edge& a, const Edge& b) { return a.weight > b.weight; };
    std::priority_queue<Edge, std::vector<Edge>, decltype(heavier)> queue(heavier);
    std::vector<bool> in_tree(graph.size());
    std::vector<Edge> tree;
    auto add = [&](int u) {
        in_tree[u] = true;
        for (const Edge& edge : graph[u]) {
            if (!in_tree[edge.to]) queue.push(edge);
        }
    };
    add(0);
    while (!queue.empty()) {
        Edge edge = queue.top();
        queue.pop();
        if (in_tree[edge.to]) continue;
        tree.push_back(edge);
        add(edge.to);
    }
    return tree;
}
