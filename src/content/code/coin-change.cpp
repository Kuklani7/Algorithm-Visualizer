#include <algorithm>
#include <vector>

/** Fewest coins that add up to amount, or -1. */
int coin_change(const std::vector<int>& coins, int amount) {
    const int impossible = amount + 1;
    std::vector<int> fewest(amount + 1, impossible);
    fewest[0] = 0;
    for (int sum = 1; sum <= amount; sum++) {
        for (int coin : coins) {
            if (coin <= sum) fewest[sum] = std::min(fewest[sum], fewest[sum - coin] + 1);
        }
    }
    return fewest[amount] == impossible ? -1 : fewest[amount];
}
