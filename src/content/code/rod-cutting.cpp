#include <utility>
#include <vector>

/** prices[i] is the price of length i + 1. Returns the best total and the pieces. */
std::pair<int, std::vector<int>> cut_rod(const std::vector<int>& prices) {
    int n = prices.size();
    std::vector<int> best(n + 1, -1), first(n + 1), pieces;
    best[0] = 0;
    for (int length = 1; length <= n; length++) {
        for (int piece = 1; piece <= length; piece++) {
            int total = prices[piece - 1] + best[length - piece];
            if (total > best[length]) {
                best[length] = total;
                first[length] = piece;
            }
        }
    }
    for (int length = n; length > 0; length -= first[length]) pieces.push_back(first[length]);
    return {best[n], pieces};
}
