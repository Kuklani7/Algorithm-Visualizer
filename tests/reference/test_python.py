"""Runs every Python reference implementation. Usage: python tests/reference/test_python.py"""

import importlib.util
import random
import sys
from itertools import combinations
from itertools import permutations as all_orders
from pathlib import Path

sys.dont_write_bytecode = True
CODE = Path(__file__).parents[2] / "src" / "content" / "code"
used = set()


def load(name):
    used.add(name)
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), CODE / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


INF = float("inf")
rng = random.Random(7)
arrays = [[rng.randint(-20, 20) for _ in range(n)] for n in list(range(10)) * 8]

# Graphs
G = {"A": "BCD", "B": "AEF", "C": "AFG", "D": "AG", "E": "B", "F": "BCH", "G": "CDH", "H": "FG"}
bfs = load("bfs").bfs
assert bfs(G, "A") == {"A": 0, "B": 1, "C": 1, "D": 1, "E": 2, "F": 2, "G": 2, "H": 3}
assert "".join(load("dfs").dfs(G, "A")) == "ABEFCGDH"
bidirectional = load("bidirectional-bfs").bidirectional_bfs
for s in G:
    for t in G:
        assert bidirectional(G, s, t) == bfs(G, s)[t]
assert bidirectional({"A": "", "B": ""}, "A", "B") is None

dijkstra, bellman_ford = load("dijkstra").dijkstra, load("bellman-ford").bellman_ford
floyd_warshall, zero_one = load("floyd-warshall").floyd_warshall, load("zero-one-bfs").zero_one_bfs
for low, high in ((0, 1), (0, 9), (-3, 9)):
    for _ in range(60):
        n = rng.randint(1, 6)
        edges = [(u, v, rng.randint(low, high)) for u in range(n) for v in range(n) if u != v and rng.random() < 0.4]
        weights = [[0 if u == v else INF for v in range(n)] for u in range(n)]
        graph = {u: [] for u in range(n)}
        for u, v, w in edges:
            weights[u][v] = w
            graph[u].append((v, w))
        matrix, negative = floyd_warshall(weights)
        result = bellman_ford(range(n), edges, 0)
        if result is None:
            assert negative
        if not negative:
            assert [result[v] for v in range(n)] == matrix[0]
        if low == 0:
            assert [dijkstra(graph, 0)[0].get(v, INF) for v in range(n)] == matrix[0]
        if high == 1:
            assert [zero_one(graph, 0).get(v, INF) for v in range(n)] == matrix[0]

a_star = load("a-star").a_star
grid = [[False] * 5 for _ in range(4)]
assert len(a_star(grid, (0, 0), (3, 4))) == 8
for r in range(4):
    grid[r][2] = True
assert a_star(grid, (0, 0), (3, 4)) is None

prim, kruskal = load("prim").prim, load("kruskal").kruskal
for _ in range(60):
    n = rng.randint(1, 5)
    edges = [(rng.randint(-5, 9), u, v) for u, v in combinations(range(n), 2)]
    graph = {u: [] for u in range(n)}
    for w, u, v in edges:
        graph[u].append((v, w))
        graph[v].append((u, w))
    best = INF
    for subset in combinations(edges, n - 1):
        reach = {0}
        for _ in range(n):
            for _, u, v in subset:
                if u in reach or v in reach:
                    reach |= {u, v}
        if len(reach) == n:
            best = min(best, sum(e[0] for e in subset))
    assert sum(e[2] for e in prim(graph, 0)) == sum(e[0] for e in kruskal(range(n), edges)) == best

assert load("connected-components").connected_components({"A": "B", "B": "A", "C": ""}) == [["A", "B"], ["C"]]
coloring = load("bipartite-check").two_coloring
assert coloring({"A": "B", "B": "AC", "C": "B"}) == {"A": 0, "B": 1, "C": 0}
assert coloring({"A": "BC", "B": "AC", "C": "AB"}) is None
cycle = load("cycle-detection")
assert cycle.has_directed_cycle({"A": "B", "B": "C", "C": "A"})
assert not cycle.has_directed_cycle({"A": "BC", "B": "C", "C": ""})
assert cycle.has_undirected_cycle({"A": "BC", "B": "AC", "C": "AB"})
assert not cycle.has_undirected_cycle({"A": "B", "B": "AC", "C": "B"})
topological = load("topological-sort").topological_sort
assert topological({"A": "BC", "B": "D", "C": "D", "D": ""}) == list("ABCD")
assert topological({"A": "B", "B": "A"}) is None
S = {"A": "B", "B": "CD", "C": "A", "D": "E", "E": "F", "F": "DH", "G": "H", "H": "G"}
for components in (load("kosaraju").kosaraju(S), load("tarjan").tarjan(S)):
    assert {frozenset(c) for c in components} == {frozenset("ABC"), frozenset("DEF"), frozenset("GH")}

# Sorting and searching
for name in ("bubble", "selection", "insertion", "merge", "quick", "heap", "counting", "radix"):
    sort = getattr(load(f"{name}-sort"), f"{name}_sort")
    for a in arrays:
        a = [abs(x) for x in a] if name == "radix" else a[:]
        expected = sorted(a)
        assert (sort(a) or a) == expected, name
for name in ("linear", "binary", "jump"):
    search = getattr(load(f"{name}-search"), f"{name}_search")
    for a in map(sorted, arrays):
        for target in range(-22, 23):
            i = search(a, target)
            assert a[i] == target if target in a else i == -1
lower, upper = load("lower-bound").lower_bound, load("upper-bound").upper_bound
for a in map(sorted, arrays):
    for target in range(-22, 23):
        assert lower(a, target) == sum(x < target for x in a)
        assert upper(a, target) == sum(x <= target for x in a)

# Dynamic programming
fibonacci = load("fibonacci")
assert [fibonacci.fibonacci(n) for n in range(9)] == [fibonacci.fibonacci_memo(n) for n in range(9)] == [0, 1, 1, 2, 3, 5, 8, 13, 21]
assert [load("climbing-stairs").climbing_stairs(n) for n in range(6)] == [1, 1, 2, 3, 5, 8]


def subsets(items):
    return (c for size in range(len(items) + 1) for c in combinations(items, size))


robber, knapsack = load("house-robber").house_robber, load("knapsack").knapsack
coin_change, subset_sum = load("coin-change").coin_change, load("subset-sum").subset_sum
lis, lcs = load("longest-increasing-subsequence").longest_increasing_subsequence, load("longest-common-subsequence").longest_common_subsequence
for a in arrays:
    a = a[:8]
    positive = [abs(x) for x in a]
    indices = range(len(a))
    assert robber(positive) == max(sum(positive[i] for i in c) for c in subsets(indices) if all(j - i > 1 for i, j in zip(c, c[1:])))
    increasing = [c for c in subsets(a) if all(x < y for x, y in zip(c, c[1:]))]
    found = lis(a)
    assert tuple(found) in increasing and len(found) == max(map(len, increasing))
    assert subset_sum(positive, 17) == any(sum(c) == 17 for c in subsets(positive))
    weights = [x % 6 + 1 for x in positive]
    value, chosen = knapsack(weights, positive, 12)
    assert value == max(sum(positive[i] for i in c) for c in subsets(indices) if sum(weights[i] for i in c) <= 12)
    assert value == sum(positive[i] for i in chosen) and sum(weights[i] for i in chosen) <= 12
assert coin_change([1, 3, 4], 6) == 2 and coin_change([2], 3) is None and coin_change([5], 0) == 0
for _ in range(40):
    x, y = ("".join(rng.choice("ABC") for _ in range(6)) for _ in range(2))
    common = {c for c in subsets(x)} & {c for c in subsets(y)}
    assert tuple(lcs(x, y)) in common and len(lcs(x, y)) == max(map(len, common))
edit = load("edit-distance").edit_distance
assert (edit("kitten", "sitting"), edit("", "abc"), edit("abc", "abc")) == (3, 3, 0)
paths = load("unique-paths").unique_paths
assert paths([[False] * 7 for _ in range(3)]) == 28
assert paths([[False] * 3, [False, True, False], [False] * 3]) == 2
assert paths([[True, False]]) == 0
assert load("minimum-path-sum").minimum_path_sum([[1, 3, 1], [1, 5, 1], [4, 2, 1]]) == 7

# Greedy and intervals
weighted, select = load("weighted-interval-scheduling").weighted_interval_scheduling, load("interval-scheduling").interval_scheduling
partition = load("interval-partitioning").interval_partitioning
for _ in range(40):
    jobs = []
    for _ in range(7):
        start = rng.randint(0, 12)
        jobs.append((start, start + rng.randint(1, 6), rng.randint(1, 9)))
    valid = [c for c in subsets(sorted(jobs, key=lambda j: j[1])) if all(p[1] <= q[0] for p, q in zip(c, c[1:]))]
    total, chosen = weighted(jobs)
    assert total == max(sum(j[2] for j in c) for c in valid) == sum(j[2] for j in chosen)
    plain = [j[:2] for j in jobs]
    assert len(select(plain)) == max(map(len, valid))
    assert len(partition(plain)) == max(sum(s <= t < e for s, e in plain) for t in range(20))
assert load("fractional-knapsack").fractional_knapsack([(10, 60), (20, 100), (30, 120)], 50) == 240
huffman = load("huffman-coding").huffman_codes
codes = huffman("abracadabra")
assert sum(len(codes[c]) for c in "abracadabra") == 23
assert not any(p != q and q.startswith(p) for p in codes.values() for q in codes.values())
assert huffman("aaa") == {"a": "0"} and huffman("") == {}
assert load("minimize-lateness").minimize_lateness([(1, 2), (2, 4), (3, 6)])[1] == 0
cache = load("offline-caching").farthest_in_future
assert cache("ABCDABEABCDE", 3) == 7 and cache("AAAA", 1) == 1

# Divide and conquer
quick_select, inversions, subarray = load("quick-select").quick_select, load("count-inversions").count_inversions, load("maximum-subarray").maximum_subarray
for a in arrays:
    assert inversions(a) == (sorted(a), sum(x > y for x, y in combinations(a, 2)))
    if a:
        assert [quick_select(a[:], k + 1) for k in range(len(a))] == sorted(a)
        assert subarray(a) == max(sum(a[i:j]) for i in range(len(a)) for j in range(i + 1, len(a) + 1))


# Data structures
def raises(error, action, *args):
    try:
        action(*args)
    except error:
        return True
    return False


stack = load("stack").Stack()
stack.push(1), stack.push(2)
assert (stack.peek(), stack.pop(), stack.pop(), len(stack)) == (2, 2, 1, 0) and raises(IndexError, stack.pop)
queue, model = load("queue").CircularQueue(3), []
for i in range(50):
    if len(model) < 3 and rng.random() < 0.6:
        queue.enqueue(i), model.append(i)
    elif model:
        assert queue.dequeue() == model.pop(0)
    assert len(queue) == len(model)
assert raises(OverflowError, lambda: [queue.enqueue(0) for _ in range(4)])

linked, model = load("linked-list").LinkedList(), []
for value in range(200):
    action = rng.random()
    index = rng.randint(0, len(model))
    if action < 0.5:
        linked.insert(index, value), model.insert(index, value)
    elif action < 0.9 and index < len(model):
        linked.delete(index), model.pop(index)
    elif action >= 0.9:
        linked.reverse(), model.reverse()
    assert list(linked) == model
    assert linked.search(value) == (model.index(value) if value in model else -1)
assert raises(IndexError, linked.delete, len(model))

bst, avl = load("binary-search-tree"), load("avl-tree")


def check(node):
    if not node:
        return 0
    left, right = check(node.left), check(node.right)
    assert abs(left - right) <= 1 and node.height == 1 + max(left, right)
    return node.height


plain = balanced = None
keys = set()
for _ in range(600):
    key = rng.randint(0, 40)
    if rng.random() < 0.55:
        plain, balanced = bst.insert(plain, key), avl.insert(balanced, key)
        keys.add(key)
    else:
        plain, balanced = bst.delete(plain, key), avl.delete(balanced, key)
        keys.discard(key)
    assert bst.inorder(plain) == bst.inorder(balanced) == sorted(keys)
    assert bst.search(plain, key) == (key in keys)
    check(balanced)

MinHeap = load("binary-heap").MinHeap
for a in arrays:
    heap = MinHeap(a)
    heap.insert(3)
    assert [heap.extract_min() for _ in range(len(heap))] == sorted(a + [3])

trie, words, table, model = load("trie").Trie(), set(), load("hash-table").HashTable(2), {}
for i in range(500):
    word = "".join(rng.choice("ab") for _ in range(rng.randint(1, 4)))
    if rng.random() < 0.6:
        trie.insert(word), words.add(word)
        table.put(word, i)
        model[word] = i
    else:
        assert trie.delete(word) == (word in words) == table.delete(word)
        words.discard(word)
        model.pop(word, None)
    assert trie.with_prefix("") == sorted(words) and trie.search(word) == (word in words)
    assert trie.with_prefix("a") == sorted(w for w in words if w[0] == "a")
    assert len(table) == len(model) and all(table.get(k) == v for k, v in model.items())

sets = load("union-find").UnionFind(6)
assert sets.union(0, 1) and sets.union(1, 2) and not sets.union(0, 2) and sets.components == 4
assert sets.find(0) == sets.find(2) != sets.find(3)

# Networks, strings and backtracking
boruvka, dag_paths = load("boruvka").boruvka, load("dag-shortest-path").dag_shortest_paths
maximum_flow, matching = load("edmonds-karp").edmonds_karp, load("bipartite-matching").maximum_matching
for _ in range(80):
    n = rng.randint(2, 6)
    edges = [(rng.randint(-3, 5), u, v) for u, v in combinations(range(n), 2) if rng.random() < 0.6]
    assert sum(e[0] for e in boruvka(n, edges)) == sum(e[0] for e in kruskal(range(n), edges))
    graph = {u: [(v, w) for w, x, v in edges if x == u] for u in range(n)}
    expected = bellman_ford(range(n), [(u, v, w) for w, u, v in edges], 0)
    found = dag_paths(graph, 0)[0]
    assert all(found.get(v, INF) == expected[v] for v in range(n))

    pipes = [(u, v, rng.randint(0, 6)) for u in range(n) for v in range(n) if u != v and rng.random() < 0.5]
    cut = lambda side: sum(c for u, v, c in pipes if u in side and v not in side)
    flow, side = maximum_flow(n, pipes, 0, n - 1)
    assert flow == cut(side) == min(cut({0, *c}) for c in subsets(range(1, n - 1)))

    options = [[v for v in range(4) if rng.random() < 0.4] for _ in range(4)]
    pairs = [(u, v) for u in range(4) for v in options[u]]
    valid = [c for c in subsets(pairs) if len({u for u, _ in c}) == len({v for _, v in c}) == len(c)]
    assert tuple(sorted(matching(options, 4))) in valid and len(matching(options, 4)) == max(map(len, valid))

searches = [load("naive-string-matching").naive_search, load("knuth-morris-pratt").kmp_search, load("z-algorithm").z_search]
for _ in range(200):
    text = "".join(rng.choice("ab") for _ in range(rng.randint(0, 20)))
    pattern = "".join(rng.choice("ab") for _ in range(rng.randint(1, 5)))
    for search in searches:
        assert search(text, pattern) == [i for i in range(len(text)) if text.startswith(pattern, i)]

assert sorted(map(tuple, load("subset-generation").subsets([1, 2, 3, 4]))) == sorted(subsets([1, 2, 3, 4]))
assert list(map(tuple, load("permutation-generation").permutations([1, 2, 3, 4]))) == list(all_orders([1, 2, 3, 4]))
queens = load("n-queens").n_queens
assert [len(queens(n)) for n in range(1, 8)] == [1, 0, 0, 2, 10, 4, 40]
puzzle = "200080300060070084030500209000105408000000000402706000301007040720040060004010003"
board = [[int(c) for c in puzzle[r * 9 : r * 9 + 9]] for r in range(9)]
assert load("sudoku").solve_sudoku(board)
assert all(c == "0" or int(c) == board[i // 9][i % 9] for i, c in enumerate(puzzle))
for i in range(9):
    box = [board[i // 3 * 3 + k // 3][i % 3 * 3 + k % 3] for k in range(9)]
    assert set(board[i]) == {row[i] for row in board} == set(box) == set(range(1, 10))

# Cutting and splitting
unbounded, rod = load("unbounded-knapsack").unbounded_knapsack, load("rod-cutting").cut_rod
can_partition, chain = load("partition-equal-subset-sum").can_partition, load("matrix-chain-multiplication").matrix_chain
palindrome = load("longest-palindromic-subsequence").longest_palindromic_subsequence


def chain_cost(p):
    if len(p) <= 2:
        return 0
    return min(chain_cost(p[: k + 1]) + chain_cost(p[k:]) + p[0] * p[k] * p[-1] for k in range(1, len(p) - 1))


for _ in range(60):
    weights, values = [rng.randint(1, 6) for _ in range(3)], [rng.randint(0, 9) for _ in range(3)]
    best = lambda w: max([0] + [values[i] + best(w - weights[i]) for i in range(3) if weights[i] <= w])
    value, picked = unbounded(weights, values, 11)
    assert value == best(11) == sum(values[i] for i in picked) and sum(weights[i] for i in picked) <= 11
    prices = [rng.randint(0, 20) for _ in range(rng.randint(1, 8))]
    best = lambda n: max([prices[i] + best(n - i - 1) for i in range(n)], default=0)
    value, pieces = rod(prices)
    assert value == best(len(prices)) == sum(prices[i - 1] for i in pieces) and sum(pieces) == len(prices)
    numbers = [rng.randint(1, 12) for _ in range(6)]
    assert can_partition(numbers) == any(2 * sum(c) == sum(numbers) for c in subsets(numbers))
    p = [rng.randint(1, 9) for _ in range(rng.randint(2, 7))]
    assert chain(p)[0] == chain_cost(p)
    word = "".join(rng.choice("abc") for _ in range(rng.randint(0, 8)))
    palindromes = ["".join(c) for c in subsets(word) if c == c[::-1]]
    assert palindrome(word) in palindromes and len(palindrome(word)) == max(map(len, palindromes))
assert chain([10, 30, 5, 60]) == (4500, "((A1 A2) A3)")

# More data structures
double, nodes, model = load("doubly-linked-list").DoublyLinkedList(), [], []
ends, line = load("deque").Deque(), []
for value in range(400):
    action, index = rng.random(), rng.randint(0, max(0, len(nodes) - 1))
    if action < 0.2 or not nodes:
        nodes.insert(0, double.insert_head(value)), model.insert(0, value)
    elif action < 0.4:
        nodes.append(double.insert_tail(value)), model.append(value)
    elif action < 0.6:
        nodes.insert(index + 1, double.insert_after(nodes[index], value)), model.insert(index + 1, value)
    else:
        double.delete(nodes.pop(index)), model.pop(index)
    assert list(double) == model and list(reversed(double)) == model[::-1]
    if rng.random() < 0.55 or not line:
        if action < 0.5:
            ends.push_front(value), line.insert(0, value)
        else:
            ends.push_back(value), line.append(value)
    elif action < 0.5:
        assert ends.pop_front() == line.pop(0)
    else:
        assert ends.pop_back() == line.pop()
    assert len(ends) == len(line)
assert raises(IndexError, load("deque").Deque().pop_back)

SegmentTree, FenwickTree = load("segment-tree").SegmentTree, load("fenwick-tree").FenwickTree
for a in filter(None, arrays):
    lowest, total, a = SegmentTree(a, min, INF), FenwickTree(a), a[:]
    for _ in range(8):
        i, x = rng.randrange(len(a)), rng.randint(-20, 20)
        lowest.update(i, x), total.add(i + 1, x - a[i])
        a[i] = x
        right = rng.randint(i, len(a) - 1)
        assert lowest.query(i, right) == min(a[i : right + 1])
        assert total.range_sum(i + 1, right + 1) == sum(a[i : right + 1])

tree, keys = load("red-black-tree").RedBlackTree(), set()


def black_height(node):
    """Checks the color rules and the order, and returns the black nodes per path."""
    if node is None:
        return 1, []
    for child in node.child:
        assert child is None or (child.parent is node and not (node.red and child.red))
    (a, left), (b, right) = black_height(node.child[0]), black_height(node.child[1])
    assert a == b
    return a + (not node.red), left + [node.key] + right


for _ in range(1500):
    key = rng.randint(0, 50)
    if rng.random() < 0.52:
        tree.insert(key), keys.add(key)
    else:
        tree.delete(key), keys.discard(key)
    assert black_height(tree.root)[1] == sorted(keys) and not (tree.root and tree.root.red)
    assert (tree.find(key) is not None) == (key in keys)

missing = {p.stem for p in CODE.glob("*.py")} - used
assert not missing, f"Not tested: {missing}"
print(f"{len(used)} Python implementations passed")
