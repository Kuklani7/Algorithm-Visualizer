import java.util.*;

/**
 * Compiles together with, and runs, every Java reference implementation:
 * javac -d build src/content/code/*.java tests/reference/ReferenceCodeTest.java
 * java -ea -cp build ReferenceCodeTest
 */
class ReferenceCodeTest {
    static final Random RANDOM = new Random(7);
    static int checked = 0;

    static void equal(Object actual, Object expected) {
        if (!Objects.deepEquals(actual, expected)) {
            throw new AssertionError("Expected " + expected + " but got " + actual);
        }
        checked++;
    }

    static List<List<Integer>> graph(String... neighbors) {
        List<List<Integer>> graph = new ArrayList<>();
        for (String list : neighbors) graph.add(list.chars().mapToObj(c -> c - 'A').toList());
        return graph;
    }

    static Set<Set<Integer>> sets(List<List<Integer>> components) {
        Set<Set<Integer>> result = new HashSet<>();
        for (List<Integer> component : components) result.add(new HashSet<>(component));
        return result;
    }

    interface Sort {
        void sort(int[] a);
    }

    public static void main(String[] args) {
        graphs();
        sortingAndSearching();
        dynamicProgramming();
        greedyAndDivide();
        structures();
        System.out.println(checked + " Java checks passed");
    }

    static void graphs() {
        Map<String, List<String>> g = Map.of(
            "A", List.of("B", "C", "D"), "B", List.of("A", "E", "F"), "C", List.of("A", "F", "G"),
            "D", List.of("A", "G"), "E", List.of("B"), "F", List.of("B", "C", "H"),
            "G", List.of("C", "D", "H"), "H", List.of("F", "G"));
        equal(BreadthFirstSearch.bfs(g, "A").toString(), "{A=0, B=1, C=1, D=1, E=2, F=2, G=2, H=3}");
        equal(String.join("", DepthFirstSearch.dfs(g, "A")), "ABEFCGDH");
        for (String s : g.keySet()) {
            for (String t : g.keySet()) equal(BidirectionalSearch.distance(g, s, t), BreadthFirstSearch.bfs(g, s).get(t));
        }
        equal(BidirectionalSearch.distance(Map.of("A", List.of(), "B", List.of()), "A", "B"), -1);

        for (int trial = 0; trial < 90; trial++) {
            int low = trial % 3 == 2 ? -3 : 0;
            int high = trial % 3 == 0 ? 1 : 9;
            int n = 1 + RANDOM.nextInt(6);
            long[][] matrix = new long[n][n];
            List<BellmanFord.Edge> edges = new ArrayList<>();
            List<List<Dijkstra.Edge>> weighted = new ArrayList<>();
            List<List<ZeroOneBfs.Edge>> binary = new ArrayList<>();
            for (int u = 0; u < n; u++) {
                weighted.add(new ArrayList<>());
                binary.add(new ArrayList<>());
                for (int v = 0; v < n; v++) {
                    matrix[u][v] = u == v ? 0 : FloydWarshall.INFINITY;
                    if (u == v || RANDOM.nextDouble() > 0.4) continue;
                    int w = low + RANDOM.nextInt(high - low + 1);
                    matrix[u][v] = w;
                    edges.add(new BellmanFord.Edge(u, v, w));
                    weighted.get(u).add(new Dijkstra.Edge(v, w));
                    binary.get(u).add(new ZeroOneBfs.Edge(v, w));
                }
            }
            if (!FloydWarshall.run(matrix)) continue;
            long[] expected = Arrays.stream(matrix[0]).map(d -> d == FloydWarshall.INFINITY ? Long.MAX_VALUE : d).toArray();
            equal(BellmanFord.distances(n, edges, 0), expected);
            if (low == 0) equal(Dijkstra.distances(weighted, 0), expected);
            if (high == 1) {
                long[] found = Arrays.stream(ZeroOneBfs.distances(binary, 0)).mapToLong(d -> d == Integer.MAX_VALUE ? Long.MAX_VALUE : d).toArray();
                equal(found, expected);
            }
        }
        equal(BellmanFord.distances(2, List.of(new BellmanFord.Edge(0, 1, 1), new BellmanFord.Edge(1, 0, -2)), 0), null);

        boolean[][] walls = new boolean[4][5];
        equal(AStar.path(walls, new AStar.Cell(0, 0), new AStar.Cell(3, 4)).size(), 8);
        for (boolean[] row : walls) row[2] = true;
        equal(AStar.path(walls, new AStar.Cell(0, 0), new AStar.Cell(3, 4)).size(), 0);

        for (int trial = 0; trial < 40; trial++) {
            int n = 1 + RANDOM.nextInt(6);
            List<List<Prim.Edge>> adjacency = new ArrayList<>();
            List<Kruskal.Edge> edges = new ArrayList<>();
            for (int u = 0; u < n; u++) adjacency.add(new ArrayList<>());
            for (int u = 0; u < n; u++) {
                for (int v = u + 1; v < n; v++) {
                    int w = RANDOM.nextInt(15) - 5;
                    adjacency.get(u).add(new Prim.Edge(u, v, w));
                    adjacency.get(v).add(new Prim.Edge(v, u, w));
                    edges.add(new Kruskal.Edge(u, v, w));
                }
            }
            List<Prim.Edge> prim = Prim.spanningTree(adjacency);
            List<Kruskal.Edge> kruskal = Kruskal.spanningForest(n, edges);
            equal(prim.size(), n - 1);
            equal(prim.stream().mapToInt(Prim.Edge::weight).sum(), kruskal.stream().mapToInt(Kruskal.Edge::weight).sum());
        }
        equal(ConnectedComponents.components(graph("B", "A", "")), new int[] {0, 0, 1});
        equal(BipartiteCheck.coloring(graph("B", "AC", "B")), new int[] {1, 2, 1});
        equal(BipartiteCheck.coloring(graph("BC", "AC", "AB")), null);
        equal(CycleDetection.hasDirectedCycle(graph("B", "C", "A")), true);
        equal(CycleDetection.hasDirectedCycle(graph("BC", "C", "")), false);
        equal(CycleDetection.hasUndirectedCycle(graph("BC", "AC", "AB")), true);
        equal(CycleDetection.hasUndirectedCycle(graph("B", "AC", "B")), false);
        equal(TopologicalSort.order(graph("BC", "D", "D", "")), Optional.of(List.of(0, 1, 2, 3)));
        equal(TopologicalSort.order(graph("B", "A")), Optional.empty());
        List<List<Integer>> strong = graph("B", "CD", "A", "E", "F", "DH", "H", "G");
        Set<Set<Integer>> expected = Set.of(Set.of(0, 1, 2), Set.of(3, 4, 5), Set.of(6, 7));
        equal(sets(Kosaraju.components(strong)), expected);
        equal(sets(Tarjan.components(strong)), expected);
    }

    static int[] array(int n, int min, int max) {
        return RANDOM.ints(n, min, max + 1).toArray();
    }

    static void sortingAndSearching() {
        List<Sort> sorts = List.of(BubbleSort::sort, SelectionSort::sort, InsertionSort::sort, MergeSort::sort, QuickSort::sort, HeapSort::sort);
        for (int n = 0; n < 30; n++) {
            int[] a = array(n, -20, 20);
            int[] sorted = a.clone();
            Arrays.sort(sorted);
            for (Sort sort : sorts) {
                int[] copy = a.clone();
                sort.sort(copy);
                equal(copy, sorted);
            }
            equal(CountingSort.sorted(a), sorted);
            int[] positive = array(n, 0, 2000);
            int[] expected = positive.clone();
            Arrays.sort(expected);
            RadixSort.sort(positive);
            equal(positive, expected);
            for (int target = -22; target <= 22; target++) {
                int t = target;
                boolean present = Arrays.stream(sorted).anyMatch(x -> x == t);
                for (int i : new int[] {LinearSearch.indexOf(sorted, t), BinarySearch.indexOf(sorted, t), JumpSearch.indexOf(sorted, t)}) {
                    equal(i >= 0 ? sorted[i] == t : !present, true);
                }
                equal((long) LowerBound.lowerBound(sorted, t), Arrays.stream(sorted).filter(x -> x < t).count());
                equal((long) UpperBound.upperBound(sorted, t), Arrays.stream(sorted).filter(x -> x <= t).count());
            }
        }
    }

    static void dynamicProgramming() {
        equal(Fibonacci.memoized(50), 12586269025L);
        equal(Fibonacci.iterative(50), 12586269025L);
        equal(ClimbingStairs.count(0), 1L);
        equal(ClimbingStairs.count(5), 8L);
        equal(HouseRobber.best(new int[] {2, 7, 9, 3, 1}), 12);
        equal(HouseRobber.best(new int[] {}), 0);
        equal(Knapsack.solve(new int[] {1, 3, 4, 5}, new int[] {1, 4, 5, 7}, 7), new Knapsack.Solution(9, List.of(1, 2)));
        equal(LongestCommonSubsequence.find("AGGTAB", "GXTXAYB"), "GTAB");
        equal(LongestIncreasingSubsequence.find(new int[] {10, 9, 2, 5, 3, 7, 101, 18}).size(), 4);
        equal(LongestIncreasingSubsequence.find(new int[] {}), List.of());
        equal(EditDistance.distance("kitten", "sitting"), 3);
        equal(EditDistance.distance("", "abc"), 3);
        equal(CoinChange.fewestCoins(new int[] {1, 3, 4}, 6), 2);
        equal(CoinChange.fewestCoins(new int[] {2}, 3), -1);
        equal(SubsetSum.isPossible(new int[] {3, 34, 4, 12, 5, 2}, 9), true);
        equal(SubsetSum.isPossible(new int[] {3, 34, 4, 12, 5, 2}, 30), false);
        equal(UniquePaths.count(new boolean[3][7]), 28L);
        equal(UniquePaths.count(new boolean[][] {{false, false, false}, {false, true, false}, {false, false, false}}), 2L);
        equal(MinimumPathSum.minimum(new int[][] {{1, 3, 1}, {1, 5, 1}, {4, 2, 1}}), 7);
        equal(WeightedIntervalScheduling.maximumWeight(List.of(
            new WeightedIntervalScheduling.Interval(0, 3, 3), new WeightedIntervalScheduling.Interval(1, 5, 5),
            new WeightedIntervalScheduling.Interval(3, 9, 8), new WeightedIntervalScheduling.Interval(9, 12, 5))), 16);
    }

    static void greedyAndDivide() {
        equal(IntervalScheduling.select(List.of(new IntervalScheduling.Interval(0, 6), new IntervalScheduling.Interval(1, 4),
            new IntervalScheduling.Interval(4, 7), new IntervalScheduling.Interval(6, 8))).size(), 2);
        equal(IntervalPartitioning.rooms(List.of(new IntervalPartitioning.Interval(0, 3), new IntervalPartitioning.Interval(1, 4),
            new IntervalPartitioning.Interval(3, 5))), 2);
        equal(FractionalKnapsack.bestValue(List.of(new FractionalKnapsack.Item(10, 60), new FractionalKnapsack.Item(20, 100),
            new FractionalKnapsack.Item(30, 120)), 50), 240.0);
        Map<Character, String> codes = Huffman.codes("abracadabra");
        equal("abracadabra".chars().map(c -> codes.get((char) c).length()).sum(), 23);
        equal(Huffman.codes("aaa"), Map.of('a', "0"));
        equal(MinimizeLateness.maximumLateness(List.of(new MinimizeLateness.Job(3, 4), new MinimizeLateness.Job(2, 3))), 1);
        equal(FarthestInFuture.misses("ABCDABEABCDE", 3), 7);
        for (int n = 1; n < 25; n++) {
            int[] a = array(n, -20, 20);
            int[] sorted = a.clone();
            Arrays.sort(sorted);
            long inversions = 0;
            long best = Long.MIN_VALUE;
            for (int i = 0; i < n; i++) {
                equal(QuickSelect.select(a.clone(), i + 1), sorted[i]);
                long sum = 0;
                for (int j = i; j < n; j++) {
                    if (a[i] > a[j]) inversions++;
                    sum += a[j];
                    best = Math.max(best, sum);
                }
            }
            equal(MaximumSubarray.maximum(a), best);
            equal(CountInversions.count(a), inversions);
        }
    }

    static void structures() {
        ArrayStack<Integer> stack = new ArrayStack<>();
        stack.push(1);
        stack.push(2);
        equal(List.of(stack.peek(), stack.pop(), stack.pop(), stack.size()), List.of(2, 2, 1, 0));
        CircularQueue queue = new CircularQueue(3);
        for (int i = 0; i < 10; i++) {
            queue.enqueue(i);
            queue.enqueue(i + 100);
            equal(queue.dequeue(), i);
            equal(queue.dequeue(), i + 100);
        }
        equal(queue.size(), 0);

        SinglyLinkedList linked = new SinglyLinkedList();
        List<Integer> model = new ArrayList<>();
        BinarySearchTree plain = new BinarySearchTree();
        AvlTree balanced = new AvlTree();
        TreeSet<Integer> keys = new TreeSet<>();
        Trie trie = new Trie();
        ChainedHashTable table = new ChainedHashTable(2);
        TreeMap<String, Integer> map = new TreeMap<>();
        for (int i = 0; i < 600; i++) {
            boolean add = RANDOM.nextDouble() < 0.55;
            int at = RANDOM.nextInt(model.size() + 1);
            if (add) {
                linked.insert(at, i);
                model.add(at, i);
            } else if (at < model.size()) {
                linked.delete(at);
                model.remove(at);
            } else {
                linked.reverse();
                Collections.reverse(model);
            }
            equal(linked.toList(), model);
            equal(linked.search(i), model.indexOf(i));

            int key = RANDOM.nextInt(40);
            String word = Integer.toString(1 + RANDOM.nextInt(30), 2);
            if (add) {
                plain.insert(key);
                balanced.insert(key);
                keys.add(key);
                trie.insert(word);
                table.put(word, i);
                map.put(word, i);
            } else {
                plain.delete(key);
                balanced.delete(key);
                keys.remove(key);
                trie.delete(word);
                equal(table.delete(word), map.remove(word) != null);
            }
            equal(plain.inorder(), new ArrayList<>(keys));
            equal(balanced.inorder(), new ArrayList<>(keys));
            equal(plain.contains(key), keys.contains(key));
            equal(balanced.height() <= 1.45 * Math.log(keys.size() + 2) / Math.log(2), true);
            equal(trie.withPrefix(""), new ArrayList<>(map.keySet()));
            equal(trie.contains(word), map.containsKey(word));
            equal(table.get(word), map.get(word));
            equal(table.size(), map.size());
        }
        MinHeap heap = new MinHeap(List.of(5, 3, 8, 1));
        heap.insert(2);
        List<Integer> out = new ArrayList<>();
        while (heap.size() > 0) out.add(heap.extractMin());
        equal(out, List.of(1, 2, 3, 5, 8));
        UnionFind sets = new UnionFind(6);
        equal(List.of(sets.union(0, 1), sets.union(1, 2), sets.union(0, 2)), List.of(true, true, false));
        equal(sets.components(), 4);
        equal(sets.find(0) == sets.find(2), true);
    }
}
