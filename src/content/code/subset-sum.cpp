#include <vector>

/** Tells whether some of the nonnegative values add up to target. */
bool subset_sum(const std::vector<int>& values, int target) {
    std::vector<bool> reachable(target + 1);
    reachable[0] = true;
    for (int value : values) {
        for (int s = target; s >= value; s--) {
            if (reachable[s - value]) reachable[s] = true;
        }
    }
    return reachable[target];
}
