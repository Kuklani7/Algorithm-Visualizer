#include <algorithm>
#include <climits>
#include <utility>
#include <vector>

/** Fewest edges between two vertices of an undirected graph, or -1. */
int bidirectional_bfs(const std::vector<std::vector<int>>& graph, int source, int target) {
    if (source == target) return 0;
    struct Side {
        std::vector<int> distance, frontier;
    };
    Side near{std::vector<int>(graph.size(), -1), {source}};
    Side far{std::vector<int>(graph.size(), -1), {target}};
    near.distance[source] = far.distance[target] = 0;
    while (!near.frontier.empty() && !far.frontier.empty()) {
        // Expand the smaller frontier by one whole level.
        if (near.frontier.size() > far.frontier.size()) std::swap(near, far);
        std::vector<int> next;
        int best = INT_MAX;
        for (int u : near.frontier) {
            int d = near.distance[u] + 1;
            for (int v : graph[u]) {
                if (far.distance[v] != -1) best = std::min(best, d + far.distance[v]);
                if (near.distance[v] == -1) {
                    near.distance[v] = d;
                    next.push_back(v);
                }
            }
        }
        if (best != INT_MAX) return best;
        near.frontier = next;
    }
    return -1;
}
