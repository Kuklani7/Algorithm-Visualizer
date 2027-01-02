#include <algorithm>
#include <vector>

struct Item {
    double weight, value;
};

/** The best value when items can be divided. Weights are positive. */
double fractional_knapsack(std::vector<Item> items, double capacity) {
    std::sort(items.begin(), items.end(), [](const Item& a, const Item& b) {
        return a.value / a.weight > b.value / b.weight;
    });
    double total = 0;
    for (const Item& item : items) {
        double taken = std::min(item.weight, capacity);
        total += item.value * taken / item.weight;
        capacity -= taken;
    }
    return total;
}
