/**
 * Compiles every C++ reference implementation in its own namespace and compares the results with
 * brute force:
 * g++ -std=c++20 -Wall -I src/content/code tests/reference/reference_test.cpp -o reference_test
 */
// All standard headers first. Their include guards make the includes inside the namespaces empty.
#include <bits/stdc++.h>

namespace a_star_code {
#include "a-star.cpp"
}
namespace avl_tree_code {
#include "avl-tree.cpp"
}
namespace bellman_ford_code {
#include "bellman-ford.cpp"
}
namespace bfs_code {
#include "bfs.cpp"
}
namespace bidirectional_bfs_code {
#include "bidirectional-bfs.cpp"
}
namespace binary_heap_code {
#include "binary-heap.cpp"
}
namespace binary_search_code {
#include "binary-search.cpp"
}
namespace binary_search_tree_code {
#include "binary-search-tree.cpp"
}
namespace bipartite_check_code {
#include "bipartite-check.cpp"
}
namespace bipartite_matching_code {
#include "bipartite-matching.cpp"
}
namespace boruvka_code {
#include "boruvka.cpp"
}
namespace bubble_sort_code {
#include "bubble-sort.cpp"
}
namespace climbing_stairs_code {
#include "climbing-stairs.cpp"
}
namespace coin_change_code {
#include "coin-change.cpp"
}
namespace connected_components_code {
#include "connected-components.cpp"
}
namespace count_inversions_code {
#include "count-inversions.cpp"
}
namespace counting_sort_code {
#include "counting-sort.cpp"
}
namespace cycle_detection_code {
#include "cycle-detection.cpp"
}
namespace dag_shortest_path_code {
#include "dag-shortest-path.cpp"
}
namespace deque_code {
#include "deque.cpp"
}
namespace dfs_code {
#include "dfs.cpp"
}
namespace dijkstra_code {
#include "dijkstra.cpp"
}
namespace doubly_linked_list_code {
#include "doubly-linked-list.cpp"
}
namespace edit_distance_code {
#include "edit-distance.cpp"
}
namespace edmonds_karp_code {
#include "edmonds-karp.cpp"
}
namespace fenwick_tree_code {
#include "fenwick-tree.cpp"
}
namespace fibonacci_code {
#include "fibonacci.cpp"
}
namespace floyd_warshall_code {
#include "floyd-warshall.cpp"
}
namespace fractional_knapsack_code {
#include "fractional-knapsack.cpp"
}
namespace hash_table_code {
#include "hash-table.cpp"
}
namespace heap_sort_code {
#include "heap-sort.cpp"
}
namespace house_robber_code {
#include "house-robber.cpp"
}
namespace huffman_coding_code {
#include "huffman-coding.cpp"
}
namespace insertion_sort_code {
#include "insertion-sort.cpp"
}
namespace interval_partitioning_code {
#include "interval-partitioning.cpp"
}
namespace interval_scheduling_code {
#include "interval-scheduling.cpp"
}
namespace jump_search_code {
#include "jump-search.cpp"
}
namespace knapsack_code {
#include "knapsack.cpp"
}
namespace knuth_morris_pratt_code {
#include "knuth-morris-pratt.cpp"
}
namespace kosaraju_code {
#include "kosaraju.cpp"
}
namespace kruskal_code {
#include "kruskal.cpp"
}
namespace linear_search_code {
#include "linear-search.cpp"
}
namespace linked_list_code {
#include "linked-list.cpp"
}
namespace longest_common_subsequence_code {
#include "longest-common-subsequence.cpp"
}
namespace longest_increasing_subsequence_code {
#include "longest-increasing-subsequence.cpp"
}
namespace longest_palindromic_subsequence_code {
#include "longest-palindromic-subsequence.cpp"
}
namespace lower_bound_code {
#include "lower-bound.cpp"
}
namespace matrix_chain_multiplication_code {
#include "matrix-chain-multiplication.cpp"
}
namespace maximum_subarray_code {
#include "maximum-subarray.cpp"
}
namespace merge_sort_code {
#include "merge-sort.cpp"
}
namespace minimize_lateness_code {
#include "minimize-lateness.cpp"
}
namespace minimum_path_sum_code {
#include "minimum-path-sum.cpp"
}
namespace n_queens_code {
#include "n-queens.cpp"
}
namespace naive_string_matching_code {
#include "naive-string-matching.cpp"
}
namespace offline_caching_code {
#include "offline-caching.cpp"
}
namespace partition_equal_subset_sum_code {
#include "partition-equal-subset-sum.cpp"
}
namespace permutation_generation_code {
#include "permutation-generation.cpp"
}
namespace prim_code {
#include "prim.cpp"
}
namespace queue_code {
#include "queue.cpp"
}
namespace quick_select_code {
#include "quick-select.cpp"
}
namespace quick_sort_code {
#include "quick-sort.cpp"
}
namespace radix_sort_code {
#include "radix-sort.cpp"
}
namespace red_black_tree_code {
#include "red-black-tree.cpp"
}
namespace rod_cutting_code {
#include "rod-cutting.cpp"
}
namespace segment_tree_code {
#include "segment-tree.cpp"
}
namespace selection_sort_code {
#include "selection-sort.cpp"
}
namespace stack_code {
#include "stack.cpp"
}
namespace subset_generation_code {
#include "subset-generation.cpp"
}
namespace subset_sum_code {
#include "subset-sum.cpp"
}
namespace sudoku_code {
#include "sudoku.cpp"
}
namespace tarjan_code {
#include "tarjan.cpp"
}
namespace topological_sort_code {
#include "topological-sort.cpp"
}
namespace trie_code {
#include "trie.cpp"
}
namespace unbounded_knapsack_code {
#include "unbounded-knapsack.cpp"
}
namespace union_find_code {
#include "union-find.cpp"
}
namespace unique_paths_code {
#include "unique-paths.cpp"
}
namespace upper_bound_code {
#include "upper-bound.cpp"
}
namespace weighted_interval_scheduling_code {
#include "weighted-interval-scheduling.cpp"
}
namespace z_algorithm_code {
#include "z-algorithm.cpp"
}
namespace zero_one_bfs_code {
#include "zero-one-bfs.cpp"
}

using std::string;
using std::vector;
using Graph = vector<vector<int>>;

std::mt19937 generator(7);
int checked = 0;

int between(int low, int high) { return std::uniform_int_distribution<int>(low, high)(generator); }
bool chance(int percent) { return between(1, 100) <= percent; }

void check(bool condition, int line) {
    checked++;
    if (condition) return;
    std::cerr << "Check failed in line " << line << "\n";
    std::exit(1);
}
#define CHECK(...) check((__VA_ARGS__), __LINE__)

template <class Action>
bool throws(Action action) {
    try {
        action();
    } catch (const std::exception&) {
        return true;
    }
    return false;
}

/** "BC,A," means that A leads to B and C, B leads to A, and C leads nowhere. */
Graph graph(const string& text) {
    Graph result(1);
    for (char c : text) {
        if (c == ',') result.emplace_back();
        else result.back().push_back(c - 'A');
    }
    return result;
}

string word(int length, const string& letters = "ab") {
    string result;
    for (int i = 0; i < length; i++) result += letters[between(0, letters.size() - 1)];
    return result;
}

vector<int> numbers(int n, int low, int high) {
    vector<int> result(n);
    for (int& x : result) x = between(low, high);
    return result;
}

int sum(const vector<int>& a) { return std::accumulate(a.begin(), a.end(), 0); }
int pick(const vector<int>& a, const vector<int>& indices) {
    int total = 0;
    for (int i : indices) total += a[i];
    return total;
}
/** Calls action with the indices of every subset of n elements. */
template <class Action>
void each_subset(int n, Action action) {
    for (int mask = 0; mask < 1 << n; mask++) {
        vector<int> indices;
        for (int i = 0; i < n; i++) if (mask >> i & 1) indices.push_back(i);
        action(indices);
    }
}
std::set<std::set<int>> groups(const Graph& components) {
    std::set<std::set<int>> result;
    for (const auto& c : components) result.insert({c.begin(), c.end()});
    return result;
}
template <class Edge>
int weight(const vector<Edge>& edges) {
    int total = 0;
    for (const Edge& e : edges) total += e.weight;
    return total;
}

void graphs() {
    Graph g = graph("BCD,AEF,AFG,AG,B,BCH,CDH,FG");
    CHECK(bfs_code::bfs(g, 0) == vector{0, 1, 1, 1, 2, 2, 2, 3});
    CHECK(dfs_code::dfs(g, 0) == graph("ABEFCGDH")[0]);
    for (int s = 0; s < 8; s++) {
        for (int t = 0; t < 8; t++) {
            CHECK(bidirectional_bfs_code::bidirectional_bfs(g, s, t) == bfs_code::bfs(g, s)[t]);
        }
    }
    CHECK(bidirectional_bfs_code::bidirectional_bfs(Graph(2), 0, 1) == -1);
    CHECK(connected_components_code::connected_components(graph("B,A,")) == vector{0, 0, 1});
    CHECK(bipartite_check_code::two_coloring(graph("B,AC,B")) == vector{0, 1, 0});
    CHECK(!bipartite_check_code::two_coloring(graph("BC,AC,AB")));
    CHECK(cycle_detection_code::has_directed_cycle(graph("B,C,A")));
    CHECK(!cycle_detection_code::has_directed_cycle(graph("BC,C,")));
    CHECK(cycle_detection_code::has_undirected_cycle(graph("BC,AC,AB")));
    CHECK(!cycle_detection_code::has_undirected_cycle(graph("B,AC,B")));
    CHECK(topological_sort_code::topological_sort(graph("BC,D,D,")) == vector{0, 1, 2, 3});
    CHECK(!topological_sort_code::topological_sort(graph("B,A")));
    std::set<std::set<int>> strong{{0, 1, 2}, {3, 4, 5}, {6, 7}};
    Graph linked = graph("B,CD,A,E,F,DH,H,G");
    CHECK(groups(kosaraju_code::kosaraju(linked)) == strong);
    CHECK(groups(tarjan_code::Tarjan(linked).components) == strong);

    for (int trial = 0; trial < 300; trial++) {
        int n = between(2, 6), low = trial % 3 == 2 ? -3 : 0, high = trial % 3 == 0 ? 1 : 9;
        const long long none = floyd_warshall_code::INFINITE;
        vector all(n, vector<long long>(n, none));
        vector<bellman_ford_code::Edge> edges, ahead;
        vector<vector<dijkstra_code::Edge>> nonnegative(n);
        vector<vector<zero_one_bfs_code::Edge>> binary(n);
        vector<vector<dag_shortest_path_code::Edge>> dag(n);
        vector<vector<prim_code::Edge>> both(n);
        vector<kruskal_code::Edge> light;
        vector<boruvka_code::Edge> same;
        vector capacity(n, vector<int>(n));
        for (int u = 0; u < n; u++) {
            all[u][u] = 0;
            for (int v = 0; v < n; v++) {
                if (u == v) continue;
                if (chance(50)) capacity[u][v] = between(0, 6);
                if (chance(55)) continue;
                int w = between(low, high);
                all[u][v] = w;
                edges.push_back({u, v, w});
                nonnegative[u].push_back({v, w});
                binary[u].push_back({v, w});
                if (u > v) continue;
                ahead.push_back({u, v, w});
                dag[u].push_back({v, w});
                both[u].push_back({u, v, w});
                both[v].push_back({v, u, w});
                light.push_back({u, v, w});
                same.push_back({u, v, w});
            }
        }
        if (floyd_warshall_code::floyd_warshall(all)) {
            vector<long long> expected = all[0];
            for (long long& d : expected) if (d == none) d = LLONG_MAX;
            CHECK(bellman_ford_code::bellman_ford(n, edges, 0) == expected);
            if (low == 0) CHECK(dijkstra_code::dijkstra(nonnegative, 0) == expected);
            if (high == 1) {
                vector<int> found = zero_one_bfs_code::zero_one_bfs(binary, 0);
                for (int v = 0; v < n; v++) CHECK(found[v] == INT_MAX ? expected[v] == LLONG_MAX : found[v] == expected[v]);
            }
        }
        CHECK(dag_shortest_path_code::dag_shortest_paths(dag, 0) == bellman_ford_code::bellman_ford(n, ahead, 0));

        auto forest = kruskal_code::kruskal(n, light);
        int smallest = INT_MAX;
        each_subset(light.size() < 12 ? light.size() : 0, [&](const vector<int>& chosen) {
            if (chosen.size() != forest.size()) return;
            vector<kruskal_code::Edge> part;
            for (int i : chosen) part.push_back(light[i]);
            if (kruskal_code::kruskal(n, part).size() == part.size()) smallest = std::min(smallest, weight(part));
        });
        if (light.size() < 12) CHECK(weight(forest) == smallest);
        CHECK(weight(boruvka_code::boruvka(n, same)) == weight(forest));
        if (static_cast<int>(forest.size()) == n - 1) CHECK(weight(prim_code::prim(both)) == weight(forest));

        int smallest_cut = INT_MAX;
        for (int mask = 1; mask < 1 << (n - 1); mask += 2) {  // Contains vertex 0, not n - 1.
            int cut = 0;
            for (int u = 0; u < n; u++) for (int v = 0; v < n; v++) if ((mask >> u & 1) && !(mask >> v & 1)) cut += capacity[u][v];
            smallest_cut = std::min(smallest_cut, cut);
        }
        CHECK(edmonds_karp_code::edmonds_karp(capacity, 0, n - 1) == smallest_cut);

        Graph options(4);
        for (auto& list : options) for (int v = 0; v < 4; v++) if (chance(40)) list.push_back(v);
        vector<int> partner = bipartite_matching_code::maximum_matching(options, 4);
        std::set<int> used;
        for (int v = 0; v < 4; v++) {
            if (partner[v] == -1) continue;
            CHECK(used.insert(partner[v]).second && std::count(options[partner[v]].begin(), options[partner[v]].end(), v));
        }
        std::function<int(int, int)> most = [&](int u, int taken) -> int {
            if (u == 4) return 0;
            int best = most(u + 1, taken);
            for (int v : options[u]) if (!(taken >> v & 1)) best = std::max(best, 1 + most(u + 1, taken | 1 << v));
            return best;
        };
        CHECK(static_cast<int>(used.size()) == most(0, 0));
    }
    CHECK(!bellman_ford_code::bellman_ford(2, {{0, 1, 1}, {1, 0, -2}}, 0));
    CHECK(throws([] { dag_shortest_path_code::dag_shortest_paths({{{1, 1}}, {{0, 1}}}, 0); }));
    vector walls(4, vector<bool>(5));
    CHECK(a_star_code::a_star(walls, {0, 0}, {3, 4}).size() == 8);
    for (int r = 0; r < 3; r++) walls[r][2] = true;
    CHECK(a_star_code::a_star(walls, {0, 0}, {0, 4}).size() == 11);
    walls[3][2] = true;
    CHECK(a_star_code::a_star(walls, {0, 0}, {3, 4}).empty());
}

void arrays() {
    for (int trial = 0; trial < 120; trial++) {
        vector<int> a = numbers(trial % 13, -20, 20), sorted = a;
        std::sort(sorted.begin(), sorted.end());
        auto sorts = [&](auto sort) {
            vector<int> copy = a;
            sort(copy);
            return copy == sorted;
        };
        CHECK(sorts([](auto& x) { bubble_sort_code::bubble_sort(x); }));
        CHECK(sorts([](auto& x) { selection_sort_code::selection_sort(x); }));
        CHECK(sorts([](auto& x) { insertion_sort_code::insertion_sort(x); }));
        CHECK(sorts([](auto& x) { merge_sort_code::merge_sort(x); }));
        CHECK(sorts([](auto& x) { quick_sort_code::quick_sort(x); }));
        CHECK(sorts([](auto& x) { heap_sort_code::heap_sort(x); }));
        CHECK(counting_sort_code::counting_sort(a) == sorted);
        vector<int> positive = numbers(trial % 13, 0, 3000), expected = positive;
        std::sort(expected.begin(), expected.end());
        radix_sort_code::radix_sort(positive);
        CHECK(positive == expected);
        for (int t = -22; t <= 22; t++) {
            bool present = std::count(a.begin(), a.end(), t) > 0;
            for (int at : {linear_search_code::linear_search(sorted, t), binary_search_code::binary_search(sorted, t), jump_search_code::jump_search(sorted, t)}) {
                CHECK(present ? at >= 0 && sorted[at] == t : at == -1);
            }
            CHECK(lower_bound_code::lower_bound(sorted, t) == static_cast<size_t>(std::count_if(a.begin(), a.end(), [&](int x) { return x < t; })));
            CHECK(upper_bound_code::upper_bound(sorted, t) == static_cast<size_t>(std::count_if(a.begin(), a.end(), [&](int x) { return x <= t; })));
        }
        long long inversions = 0, best = LLONG_MIN;
        for (size_t i = 0; i < a.size(); i++) {
            CHECK(quick_select_code::quick_select(a, i + 1) == sorted[i]);
            long long total = 0;
            for (size_t j = i; j < a.size(); j++) {
                inversions += a[i] > a[j];
                best = std::max(best, total += a[j]);
            }
        }
        vector<int> copy = a;
        CHECK(count_inversions_code::count_inversions(copy) == inversions && copy == sorted);
        if (!a.empty()) CHECK(maximum_subarray_code::maximum_subarray(a, 0, a.size() - 1) == best);
    }
}

void strings_and_backtracking() {
    for (int trial = 0; trial < 300; trial++) {
        string text = word(between(0, 20)), pattern = word(between(1, 5));
        vector<int> expected;
        for (size_t i = 0; i < text.size(); i++) if (text.compare(i, pattern.size(), pattern) == 0) expected.push_back(i);
        CHECK(naive_string_matching_code::naive_search(text, pattern) == expected);
        CHECK(knuth_morris_pratt_code::kmp_search(text, pattern) == expected);
        CHECK(z_algorithm_code::z_search(text, pattern) == expected);
    }
    Graph subsets = subset_generation_code::subsets({1, 2, 3, 4}), orders = permutation_generation_code::permutations({1, 2, 3, 4});
    CHECK(subsets.size() == 16 && std::set(subsets.begin(), subsets.end()).size() == 16);
    CHECK(orders.size() == 24 && std::set(orders.begin(), orders.end()).size() == 24);
    const int counts[] = {1, 0, 0, 2, 10, 4, 40};
    for (int n = 1; n <= 7; n++) CHECK(n_queens_code::n_queens(n).size() == static_cast<size_t>(counts[n - 1]));
    const string puzzle = "200080300060070084030500209000105408000000000402706000301007040720040060004010003";
    sudoku_code::Board board;
    for (int i = 0; i < 81; i++) board[i / 9][i % 9] = puzzle[i] - '0';
    CHECK(sudoku_code::solve_sudoku(board));
    for (int i = 0; i < 81; i++) CHECK(puzzle[i] == '0' || board[i / 9][i % 9] == puzzle[i] - '0');
    for (int i = 0; i < 9; i++) {
        std::set<int> row, column, box;
        for (int k = 0; k < 9; k++) {
            row.insert(board[i][k]);
            column.insert(board[k][i]);
            box.insert(board[i / 3 * 3 + k / 3][i % 3 * 3 + k % 3]);
        }
        CHECK(row.size() == 9 && column.size() == 9 && box.size() == 9);
    }
}

void dynamic_programming() {
    vector<long long> memo(51, -1);
    CHECK(fibonacci_code::fibonacci(50) == 12586269025 && fibonacci_code::fibonacci_memo(50, memo) == 12586269025);
    CHECK(climbing_stairs_code::climbing_stairs(0) == 1 && climbing_stairs_code::climbing_stairs(5) == 8);
    CHECK(coin_change_code::coin_change({1, 3, 4}, 6) == 2 && coin_change_code::coin_change({2}, 3) == -1 && coin_change_code::coin_change({5}, 0) == 0);
    CHECK(edit_distance_code::edit_distance("kitten", "sitting") == 3 && edit_distance_code::edit_distance("", "abc") == 3);
    CHECK(unique_paths_code::unique_paths(vector(3, vector<bool>(7))) == 28);
    CHECK(unique_paths_code::unique_paths({{false, false, false}, {false, true, false}, {false, false, false}}) == 2);
    CHECK(minimum_path_sum_code::minimum_path_sum({{1, 3, 1}, {1, 5, 1}, {4, 2, 1}}) == 7);
    CHECK(matrix_chain_multiplication_code::matrix_chain({10, 30, 5, 60}) == std::pair{4500LL, string("((A1 A2) A3)")});
    for (int trial = 0; trial < 80; trial++) {
        int n = between(1, 7);
        vector<int> values = numbers(n, 1, 12), weights = numbers(n, 1, 6);
        int best_packed = 0, best_robbed = 0;
        size_t rising = 0;
        bool reaches = false, splits = false;
        each_subset(n, [&](const vector<int>& chosen) {
            int value = pick(values, chosen);
            bool apart = true, grows = true;
            for (size_t i = 1; i < chosen.size(); i++) {
                apart &= chosen[i] - chosen[i - 1] > 1;
                grows &= values[chosen[i]] > values[chosen[i - 1]];
            }
            if (pick(weights, chosen) <= 11) best_packed = std::max(best_packed, value);
            if (apart) best_robbed = std::max(best_robbed, value);
            if (grows) rising = std::max(rising, chosen.size());
            reaches |= value == 17;
            splits |= 2 * value == sum(values);
        });
        auto [packed, items] = knapsack_code::knapsack(weights, values, 11);
        CHECK(packed == best_packed && pick(values, items) == packed && pick(weights, items) <= 11);
        CHECK(house_robber_code::house_robber(values) == best_robbed);
        CHECK(subset_sum_code::subset_sum(values, 17) == reaches);
        CHECK(partition_equal_subset_sum_code::can_partition(values) == splits);
        vector<int> sequence = longest_increasing_subsequence_code::longest_increasing_subsequence(values);
        CHECK(sequence.size() == rising && std::is_sorted(sequence.begin(), sequence.end(), std::less_equal<int>()));

        std::function<int(int)> many = [&](int w) {
            int best = 0;
            for (int i = 0; i < n; i++) if (weights[i] <= w) best = std::max(best, values[i] + many(w - weights[i]));
            return best;
        };
        auto [value, used] = unbounded_knapsack_code::unbounded_knapsack(weights, values, 9);
        CHECK(value == many(9) && pick(values, used) == value && pick(weights, used) <= 9);
        std::function<int(int)> rod = [&](int length) {
            int best = 0;
            for (int i = 0; i < length; i++) best = std::max(best, values[i] + rod(length - i - 1));
            return best;
        };
        auto [price, pieces] = rod_cutting_code::cut_rod(values);
        CHECK(price == rod(n) && sum(pieces) == n);
        std::function<int(int, int)> chain = [&](int i, int j) {
            int best = j - i < 2 ? 0 : INT_MAX;
            for (int k = i + 1; k < j; k++) best = std::min(best, chain(i, k) + chain(k, j) + values[i] * values[k] * values[j]);
            return best;
        };
        if (n > 1) CHECK(matrix_chain_multiplication_code::matrix_chain(values).first == chain(0, n - 1));

        string x = word(between(0, 7), "abc"), y = word(between(0, 7), "abc");
        std::set<string> parts;
        each_subset(x.size(), [&](const vector<int>& chosen) {
            string part;
            for (int i : chosen) part += x[i];
            parts.insert(part);
        });
        size_t shared = 0, mirrored = 0;
        for (const string& part : parts) if (part == string(part.rbegin(), part.rend())) mirrored = std::max(mirrored, part.size());
        bool found = false;
        string common = longest_common_subsequence_code::longest_common_subsequence(x, y);
        each_subset(y.size(), [&](const vector<int>& chosen) {
            string part;
            for (int i : chosen) part += y[i];
            if (parts.count(part)) shared = std::max(shared, part.size());
            found |= part == common;
        });
        CHECK(found && parts.count(common) && common.size() == shared);
        string palindrome = longest_palindromic_subsequence_code::longest_palindromic_subsequence(x);
        CHECK(parts.count(palindrome) && palindrome.size() == mirrored && palindrome == string(palindrome.rbegin(), palindrome.rend()));
    }
}

void greedy() {
    for (int trial = 0; trial < 60; trial++) {
        vector<weighted_interval_scheduling_code::Interval> jobs;
        for (int i = 0; i < 7; i++) {
            int start = between(0, 12);
            jobs.push_back({start, start + between(1, 6), between(1, 9)});
        }
        std::sort(jobs.begin(), jobs.end(), [](auto& a, auto& b) { return a.end < b.end; });
        vector<interval_scheduling_code::Interval> plain;
        vector<interval_partitioning_code::Interval> rooms;
        for (auto& j : jobs) {
            plain.push_back({j.start, j.end});
            rooms.push_back({j.start, j.end});
        }
        int heaviest = 0, overlap = 0;
        size_t most = 0;
        each_subset(7, [&](const vector<int>& chosen) {
            int total = 0;
            for (size_t i = 0; i < chosen.size(); i++) {
                if (i > 0 && jobs[chosen[i - 1]].end > jobs[chosen[i]].start) return;
                total += jobs[chosen[i]].weight;
            }
            heaviest = std::max(heaviest, total);
            most = std::max(most, chosen.size());
        });
        for (int t = 0; t < 20; t++) overlap = std::max<int>(overlap, std::count_if(jobs.begin(), jobs.end(), [&](auto& j) { return j.start <= t && t < j.end; }));
        CHECK(weighted_interval_scheduling_code::weighted_interval_scheduling(jobs) == heaviest);
        CHECK(interval_scheduling_code::interval_scheduling(plain).size() == most);
        CHECK(interval_partitioning_code::interval_partitioning(rooms) == overlap);

        vector<minimize_lateness_code::Job> tasks;
        for (int i = 0; i < 5; i++) tasks.push_back({between(1, 5), between(1, 12)});
        vector<int> order{0, 1, 2, 3, 4};
        int least = INT_MAX;
        do {
            int time = 0, late = 0;
            for (int i : order) late = std::max(late, (time += tasks[i].duration) - tasks[i].deadline);
            least = std::min(least, late);
        } while (std::next_permutation(order.begin(), order.end()));
        CHECK(minimize_lateness_code::minimize_lateness(tasks) == least);
    }
    CHECK(fractional_knapsack_code::fractional_knapsack({{10, 60}, {20, 100}, {30, 120}}, 50) == 240);
    auto codes = huffman_coding_code::huffman_codes("abracadabra");
    size_t length = 0;
    for (char c : string("abracadabra")) length += codes[c].size();
    CHECK(length == 23);
    CHECK(huffman_coding_code::huffman_codes("aaa") == std::map<char, string>{{'a', "0"}});
    CHECK(huffman_coding_code::huffman_codes("").empty());
    CHECK(offline_caching_code::farthest_in_future("ABCDABEABCDE", 3) == 7 && offline_caching_code::farthest_in_future("AAAA", 1) == 1);
}

int black_height(const red_black_tree_code::RedBlackTree::Node* node, vector<int>& keys) {
    if (!node) return 1;
    for (auto* child : node->child) if (child) CHECK(child->parent == node && !(node->red && child->red));
    int left = black_height(node->child[0], keys);
    keys.push_back(node->key);
    CHECK(black_height(node->child[1], keys) == left);
    return left + !node->red;
}
int avl_height(const avl_tree_code::Tree& tree) {
    if (!tree) return 0;
    int left = avl_height(tree->left), right = avl_height(tree->right);
    CHECK(std::abs(left - right) <= 1 && tree->height == 1 + std::max(left, right));
    return tree->height;
}

void structures() {
    stack_code::Stack stack;
    CHECK(throws([&] { stack.pop(); }));
    queue_code::CircularQueue queue(3);
    std::deque<int> waiting, line;
    linked_list_code::LinkedList single;
    vector<int> chain;
    doubly_linked_list_code::DoublyLinkedList linked;
    vector<doubly_linked_list_code::DoublyLinkedList::Node*> nodes;
    deque_code::Deque deque;
    CHECK(throws([&] { queue.dequeue(); }) && throws([&] { deque.pop_back(); }));
    binary_search_tree_code::Tree plain;
    avl_tree_code::Tree balanced;
    red_black_tree_code::RedBlackTree red_black;
    std::set<int> keys;
    trie_code::Trie trie;
    hash_table_code::HashTable table;
    std::map<string, int> map;
    for (int i = 0; i < 2000; i++) {
        int action = between(0, 5);
        stack.push(i);
        CHECK(stack.size() == 1 && stack.peek() == i && stack.pop() == i);
        if (waiting.size() < 3 && action < 3) {
            queue.enqueue(i);
            waiting.push_back(i);
        } else if (!waiting.empty()) {
            CHECK(queue.dequeue() == waiting.front());
            waiting.pop_front();
        }
        CHECK(queue.size() == waiting.size());

        int at = between(0, chain.size());
        if (action < 3) {
            single.insert(at, i);
            chain.insert(chain.begin() + at, i);
        } else if (at < static_cast<int>(chain.size())) {
            single.erase(at);
            chain.erase(chain.begin() + at);
        } else {
            single.reverse();
            std::reverse(chain.begin(), chain.end());
        }
        CHECK(single.values() == chain);

        int index = nodes.empty() ? 0 : between(0, nodes.size() - 1);
        if (nodes.empty() || action == 0) nodes.insert(nodes.begin(), linked.insert_head(i));
        else if (action == 1) nodes.push_back(linked.insert_tail(i));
        else if (action == 2) nodes.insert(nodes.begin() + index + 1, linked.insert_after(nodes[index], i));
        else {
            linked.erase(nodes[index]);
            nodes.erase(nodes.begin() + index);
        }
        vector<int> expected;
        for (auto* node : nodes) expected.push_back(node->value);
        CHECK(linked.forward() == expected);
        std::reverse(expected.begin(), expected.end());
        CHECK(linked.backward() == expected);

        if (line.empty() || action == 0) { deque.push_front(i); line.push_front(i); }
        else if (action < 3) { deque.push_back(i); line.push_back(i); }
        else if (action == 3) { CHECK(deque.pop_front() == line.front()); line.pop_front(); }
        else { CHECK(deque.pop_back() == line.back()); line.pop_back(); }
        CHECK(deque.size() == line.size());

        int key = between(0, 45);
        string text = word(between(1, 4));
        if (chance(54)) {
            binary_search_tree_code::insert(plain, key);
            avl_tree_code::insert(balanced, key);
            red_black.insert(key);
            keys.insert(key);
            trie.insert(text);
            table.put(text, i);
            map[text] = i;
        } else {
            binary_search_tree_code::erase(plain, key);
            avl_tree_code::erase(balanced, key);
            red_black.erase(key);
            keys.erase(key);
            bool existed = map.erase(text) > 0;
            CHECK(trie.erase(text) == existed && table.erase(text) == existed);
        }
        vector<int> sorted(keys.begin(), keys.end()), a, b, c;
        binary_search_tree_code::inorder(plain, a);
        avl_tree_code::inorder(balanced, b);
        black_height(red_black.root, c);
        avl_height(balanced);
        CHECK(a == sorted && b == sorted && c == sorted);
        CHECK(binary_search_tree_code::contains(plain, key) == (keys.count(key) > 0));
        CHECK((red_black.find(key) != nullptr) == (keys.count(key) > 0));
        vector<string> words;
        for (auto& [k, v] : map) words.push_back(k);
        CHECK(trie.with_prefix("") == words && trie.contains(text) == (map.count(text) > 0));
        CHECK(table.size() == map.size() && table.get(text) == (map.count(text) ? std::optional(map[text]) : std::nullopt));
    }
    CHECK(throws([&] { single.erase(chain.size()); }));

    for (int trial = 0; trial < 100; trial++) {
        vector<int> values = numbers(between(1, 12), -20, 20), sorted = values, taken;
        binary_heap_code::MinHeap heap(values);
        heap.insert(3);
        sorted.push_back(3);
        std::sort(sorted.begin(), sorted.end());
        while (heap.size() > 0) taken.push_back(heap.extract_min());
        CHECK(taken == sorted);
        segment_tree_code::SegmentTree lowest(values, [](int a, int b) { return std::min(a, b); }, INT_MAX);
        fenwick_tree_code::FenwickTree totals(values);
        for (int i = 0; i < 10; i++) {
            int left = between(0, values.size() - 1), right = between(left, values.size() - 1), x = between(-20, 20);
            lowest.update(left, x);
            totals.add(left + 1, x - values[left]);
            values[left] = x;
            CHECK(lowest.query(left, right) == *std::min_element(values.begin() + left, values.begin() + right + 1));
            CHECK(totals.range_sum(left + 1, right + 1) == std::accumulate(values.begin() + left, values.begin() + right + 1, 0LL));
        }
    }
    union_find_code::UnionFind sets(6);
    CHECK(sets.unite(0, 1) && sets.unite(1, 2) && !sets.unite(0, 2) && sets.components == 4);
    CHECK(sets.find(0) == sets.find(2) && sets.find(0) != sets.find(3));
}

int main() {
    graphs();
    arrays();
    strings_and_backtracking();
    dynamic_programming();
    greedy();
    structures();
    std::cout << checked << " C++ checks passed\n";
}
