#include <vector>

using Graph = std::vector<std::vector<int>>;
enum class State { unvisited, active, done };

bool reaches_active(const Graph& graph, int u, std::vector<State>& state) {
    state[u] = State::active;
    for (int v : graph[u]) {
        if (state[v] == State::active) return true;  // Back into the current path.
        if (state[v] == State::unvisited && reaches_active(graph, v, state)) return true;
    }
    state[u] = State::done;
    return false;
}

bool has_directed_cycle(const Graph& graph) {
    std::vector<State> state(graph.size(), State::unvisited);
    for (size_t u = 0; u < graph.size(); u++) {
        if (state[u] == State::unvisited && reaches_active(graph, u, state)) return true;
    }
    return false;
}

bool reaches_visited(const Graph& graph, int u, int parent, std::vector<bool>& visited) {
    visited[u] = true;
    for (int v : graph[u]) {
        if (v == parent) continue;
        if (visited[v] || reaches_visited(graph, v, u, visited)) return true;
    }
    return false;
}

/** For graphs without parallel edges. */
bool has_undirected_cycle(const Graph& graph) {
    std::vector<bool> visited(graph.size());
    for (size_t u = 0; u < graph.size(); u++) {
        if (!visited[u] && reaches_visited(graph, u, -1, visited)) return true;
    }
    return false;
}
