#include <vector>

void fill(const std::vector<int>& items, std::vector<bool>& used, std::vector<int>& order,
          std::vector<std::vector<int>>& result) {
    if (order.size() == items.size()) {
        result.push_back(order);
        return;
    }
    for (size_t i = 0; i < items.size(); i++) {
        if (used[i]) continue;
        used[i] = true;
        order.push_back(items[i]);
        fill(items, used, order, result);
        order.pop_back();
        used[i] = false;
    }
}

std::vector<std::vector<int>> permutations(const std::vector<int>& items) {
    std::vector<std::vector<int>> result;
    std::vector<bool> used(items.size());
    std::vector<int> order;
    fill(items, used, order, result);
    return result;
}
