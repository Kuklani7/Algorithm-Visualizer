#include <algorithm>
#include <climits>
#include <queue>
#include <vector>

/** Maximum flow for a matrix of capacities. */
int edmonds_karp(std::vector<std::vector<int>> residual, int source, int sink) {
    int n = residual.size(), flow = 0;
    while (true) {
        std::vector<int> previous(n, -1);
        std::queue<int> queue;
        previous[source] = source;
        queue.push(source);
        while (!queue.empty() && previous[sink] == -1) {
            int u = queue.front();
            queue.pop();
            for (int v = 0; v < n; v++) {
                if (previous[v] == -1 && residual[u][v] > 0) {
                    previous[v] = u;
                    queue.push(v);
                }
            }
        }
        if (previous[sink] == -1) return flow;

        int bottleneck = INT_MAX;
        for (int v = sink; v != source; v = previous[v]) {
            bottleneck = std::min(bottleneck, residual[previous[v]][v]);
        }
        for (int v = sink; v != source; v = previous[v]) {
            residual[previous[v]][v] -= bottleneck;
            residual[v][previous[v]] += bottleneck;  // This much can be taken back later.
        }
        flow += bottleneck;
    }
}
