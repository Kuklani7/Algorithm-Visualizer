#include <utility>
#include <vector>

/** The best value and the indices of the items used. Items may repeat. */
std::pair<int, std::vector<int>> unbounded_knapsack(const std::vector<int>& weights,
                                                    const std::vector<int>& values, int capacity) {
    std::vector<int> best(capacity + 1), choice(capacity + 1, -1), used;
    for (int w = 1; w <= capacity; w++) {
        for (size_t i = 0; i < weights.size(); i++) {
            if (weights[i] <= w && values[i] + best[w - weights[i]] > best[w]) {
                best[w] = values[i] + best[w - weights[i]];
                choice[w] = i;
            }
        }
    }
    for (int w = capacity; choice[w] != -1; w -= weights[choice[w]]) used.push_back(choice[w]);
    return {best[capacity], used};
}
