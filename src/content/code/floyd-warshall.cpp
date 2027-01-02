#include <algorithm>
#include <vector>

constexpr long long INFINITE = 1e15;

/**
 * Turns a matrix of weights into a matrix of distances. Missing edges are INFINITE.
 * Returns false if there is a negative cycle.
 */
bool floyd_warshall(std::vector<std::vector<long long>>& distance) {
    int n = distance.size();
    for (int k = 0; k < n; k++) {
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (distance[i][k] == INFINITE || distance[k][j] == INFINITE) continue;
                distance[i][j] = std::min(distance[i][j], distance[i][k] + distance[k][j]);
            }
        }
    }
    for (int v = 0; v < n; v++) {
        if (distance[v][v] < 0) return false;
    }
    return true;
}
