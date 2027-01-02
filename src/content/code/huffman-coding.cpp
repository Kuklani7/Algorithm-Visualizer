#include <map>
#include <queue>
#include <string>
#include <utility>
#include <vector>

/** A prefix code with the shortest possible total length. */
std::map<char, std::string> huffman_codes(const std::string& text) {
    std::map<char, int> counts;
    for (char symbol : text) counts[symbol]++;

    // A tree is stored as its symbols with the codes so far.
    using Tree = std::pair<int, std::map<char, std::string>>;
    auto rarer = [](const Tree& a, const Tree& b) { return a.first > b.first; };
    std::priority_queue<Tree, std::vector<Tree>, decltype(rarer)> trees(rarer);
    for (auto [symbol, count] : counts) {
        trees.push({count, {{symbol, counts.size() == 1 ? "0" : ""}}});
    }
    while (trees.size() > 1) {
        Tree merged{0, {}};
        for (std::string bit : {"0", "1"}) {
            Tree tree = trees.top();
            trees.pop();
            merged.first += tree.first;
            for (auto& [symbol, code] : tree.second) merged.second[symbol] = bit + code;
        }
        trees.push(merged);
    }
    return trees.empty() ? std::map<char, std::string>{} : trees.top().second;
}
