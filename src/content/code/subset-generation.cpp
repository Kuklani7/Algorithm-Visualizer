#include <vector>

void decide(const std::vector<int>& items, size_t i, std::vector<int>& chosen,
            std::vector<std::vector<int>>& result) {
    if (i == items.size()) {
        result.push_back(chosen);
        return;
    }
    chosen.push_back(items[i]);
    decide(items, i + 1, chosen, result);
    chosen.pop_back();
    decide(items, i + 1, chosen, result);
}

std::vector<std::vector<int>> subsets(const std::vector<int>& items) {
    std::vector<std::vector<int>> result;
    std::vector<int> chosen;
    decide(items, 0, chosen, result);
    return result;
}
