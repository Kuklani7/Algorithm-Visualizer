#include <vector>

using Neighbors = std::vector<std::vector<int>>;

bool find_partner(const Neighbors& neighbors, int u, std::vector<bool>& visited,
                  std::vector<int>& partner) {
    for (int v : neighbors[u]) {
        if (visited[v]) continue;
        visited[v] = true;
        // Take v if it is free, or if its current partner can move elsewhere.
        if (partner[v] == -1 || find_partner(neighbors, partner[v], visited, partner)) {
            partner[v] = u;
            return true;
        }
    }
    return false;
}

/** For each right vertex its left partner, or -1. neighbors[u] belongs to left vertex u. */
std::vector<int> maximum_matching(const Neighbors& neighbors, int right_size) {
    std::vector<int> partner(right_size, -1);
    for (size_t u = 0; u < neighbors.size(); u++) {
        std::vector<bool> visited(right_size);
        find_partner(neighbors, u, visited, partner);
    }
    return partner;
}
