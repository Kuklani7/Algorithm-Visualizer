import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_ENTRIES } from "@/algorithms/catalog";
import { aStar } from "@/content/code/a-star";
import * as avl from "@/content/code/avl-tree";
import { bellmanFord } from "@/content/code/bellman-ford";
import { bfs } from "@/content/code/bfs";
import { bidirectionalBfs } from "@/content/code/bidirectional-bfs";
import { MinHeap } from "@/content/code/binary-heap";
import { binarySearch } from "@/content/code/binary-search";
import * as bst from "@/content/code/binary-search-tree";
import { twoColoring } from "@/content/code/bipartite-check";
import { maximumMatching } from "@/content/code/bipartite-matching";
import { boruvka } from "@/content/code/boruvka";
import { bubbleSort } from "@/content/code/bubble-sort";
import { climbingStairs } from "@/content/code/climbing-stairs";
import { coinChange } from "@/content/code/coin-change";
import { connectedComponents } from "@/content/code/connected-components";
import { countInversions } from "@/content/code/count-inversions";
import { countingSort } from "@/content/code/counting-sort";
import { hasDirectedCycle, hasUndirectedCycle } from "@/content/code/cycle-detection";
import { dagShortestPaths } from "@/content/code/dag-shortest-path";
import { Deque } from "@/content/code/deque";
import { dfs } from "@/content/code/dfs";
import { dijkstra } from "@/content/code/dijkstra";
import { DoublyLinkedList, type Node } from "@/content/code/doubly-linked-list";
import { editDistance } from "@/content/code/edit-distance";
import { edmondsKarp } from "@/content/code/edmonds-karp";
import { FenwickTree } from "@/content/code/fenwick-tree";
import { fibonacci, fibonacciMemo } from "@/content/code/fibonacci";
import { floydWarshall } from "@/content/code/floyd-warshall";
import { fractionalKnapsack } from "@/content/code/fractional-knapsack";
import { HashTable } from "@/content/code/hash-table";
import { heapSort } from "@/content/code/heap-sort";
import { houseRobber } from "@/content/code/house-robber";
import { huffmanCodes } from "@/content/code/huffman-coding";
import { insertionSort } from "@/content/code/insertion-sort";
import { intervalPartitioning } from "@/content/code/interval-partitioning";
import { intervalScheduling } from "@/content/code/interval-scheduling";
import { jumpSearch } from "@/content/code/jump-search";
import { knapsack } from "@/content/code/knapsack";
import { kmpSearch } from "@/content/code/knuth-morris-pratt";
import { kosaraju } from "@/content/code/kosaraju";
import { kruskal } from "@/content/code/kruskal";
import { linearSearch } from "@/content/code/linear-search";
import { LinkedList } from "@/content/code/linked-list";
import { longestCommonSubsequence } from "@/content/code/longest-common-subsequence";
import { longestIncreasingSubsequence } from "@/content/code/longest-increasing-subsequence";
import { longestPalindromicSubsequence } from "@/content/code/longest-palindromic-subsequence";
import { lowerBound } from "@/content/code/lower-bound";
import { matrixChain } from "@/content/code/matrix-chain-multiplication";
import { maximumSubarray } from "@/content/code/maximum-subarray";
import { mergeSort } from "@/content/code/merge-sort";
import { minimizeLateness } from "@/content/code/minimize-lateness";
import { minimumPathSum } from "@/content/code/minimum-path-sum";
import { nQueens } from "@/content/code/n-queens";
import { naiveSearch } from "@/content/code/naive-string-matching";
import { farthestInFuture } from "@/content/code/offline-caching";
import { canPartition } from "@/content/code/partition-equal-subset-sum";
import { permutations } from "@/content/code/permutation-generation";
import { prim } from "@/content/code/prim";
import { CircularQueue } from "@/content/code/queue";
import { quickSelect } from "@/content/code/quick-select";
import { quickSort } from "@/content/code/quick-sort";
import { radixSort } from "@/content/code/radix-sort";
import { type Node as RedBlackNode, RedBlackTree } from "@/content/code/red-black-tree";
import { cutRod } from "@/content/code/rod-cutting";
import { SegmentTree } from "@/content/code/segment-tree";
import { selectionSort } from "@/content/code/selection-sort";
import { Stack } from "@/content/code/stack";
import { subsets } from "@/content/code/subset-generation";
import { subsetSum } from "@/content/code/subset-sum";
import { solveSudoku } from "@/content/code/sudoku";
import { tarjan } from "@/content/code/tarjan";
import { topologicalSort } from "@/content/code/topological-sort";
import { Trie } from "@/content/code/trie";
import { unboundedKnapsack } from "@/content/code/unbounded-knapsack";
import { UnionFind } from "@/content/code/union-find";
import { uniquePaths } from "@/content/code/unique-paths";
import { upperBound } from "@/content/code/upper-bound";
import { weightedIntervalScheduling } from "@/content/code/weighted-interval-scheduling";
import { zSearch } from "@/content/code/z-algorithm";
import { zeroOneBfs } from "@/content/code/zero-one-bfs";
import { createRandom } from "@/utils/random";

/** Runs the displayed TypeScript code against brute force and against independent variants. */
const random = createRandom(7);
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const list = <T>(n: number, item: (i: number) => T) => Array.from({ length: n }, (_, i) => item(i));
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
const ascending = (a: number, b: number) => a - b;
/** "BC A" means that A leads to B and C, and B leads to A. */
const graph = (text: string) => text.split(",").map((n) => [...n].map((c) => c.charCodeAt(0) - 65));
const groups = (components: number[][]) => components.map((c) => c.sort().join("")).sort();
const word = (n: number, letters = "ab") =>
  list(n, () => letters[int(0, letters.length - 1)]).join("");
const arrays = list(80, (i) => list(i % 12, () => int(-20, 20)));
type Edge = { from: number; to: number; weight: number };
const weightOf = (edges: readonly Edge[]) => sum(edges.map((e) => e.weight));

describe("TypeScript reference code", () => {
  it("exists in four languages for every algorithm", () => {
    const files = new Set(readdirSync("src/content/code"));
    for (const { id } of ALL_ENTRIES)
      for (const extension of ["java", "py", "cpp", "ts"])
        expect(files.has(`${id}.${extension}`), `${id}.${extension}`).toBe(true);
    expect(files.size).toBe(ALL_ENTRIES.length * 4);
  });

  it("traversal, components and order", () => {
    const g = graph("BCD,AEF,AFG,AG,B,BCH,CDH,FG");
    expect(bfs(g, 0)).toEqual([0, 1, 1, 1, 2, 2, 2, 3]);
    expect(dfs(g, 0)).toEqual(graph("ABEFCGDH")[0]);
    for (let s = 0; s < 8; s++)
      for (let t = 0; t < 8; t++) expect(bidirectionalBfs(g, s, t)).toBe(bfs(g, s)[t]);
    expect(bidirectionalBfs([[], []], 0, 1)).toBe(-1);
    expect(connectedComponents(graph("B,A,"))).toEqual([0, 0, 1]);
    expect(twoColoring(graph("B,AC,B"))).toEqual([0, 1, 0]);
    expect(twoColoring(graph("BC,AC,AB"))).toBeNull();
    expect(hasDirectedCycle(graph("B,C,A"))).toBe(true);
    expect(hasDirectedCycle(graph("BC,C,"))).toBe(false);
    expect(hasUndirectedCycle(graph("BC,AC,AB"))).toBe(true);
    expect(hasUndirectedCycle(graph("B,AC,B"))).toBe(false);
    expect(topologicalSort(graph("BC,D,D,"))).toEqual([0, 1, 2, 3]);
    expect(topologicalSort(graph("B,A"))).toBeNull();
    const strong = graph("B,CD,A,E,F,DH,H,G");
    expect(groups(kosaraju(strong))).toEqual(["012", "345", "67"]);
    expect(groups(tarjan(strong))).toEqual(["012", "345", "67"]);
  });

  it("shortest paths, spanning trees, flow and matching", () => {
    for (let trial = 0; trial < 150; trial++) {
      const n = int(2, 6);
      const [low, high] = [
        [0, 1],
        [0, 9],
        [-3, 9],
      ][trial % 3];
      const edges: Edge[] = [];
      for (let from = 0; from < n; from++)
        for (let to = 0; to < n; to++)
          if (from !== to && random() < 0.4) edges.push({ from, to, weight: int(low, high) });
      const adjacency = list(n, (u) => edges.filter((e) => e.from === u));
      const all = floydWarshall(
        list(n, (u) =>
          list(n, (v) =>
            u === v ? 0 : (edges.find((e) => e.from === u && e.to === v)?.weight ?? Infinity),
          ),
        ),
      );
      const found = bellmanFord(n, edges, 0);
      if (all.every((row, v) => row[v] >= 0)) expect(found).toEqual(all[0]);
      else if (!found) expect(all.some((row, v) => row[v] < 0)).toBe(true);
      if (low === 0) expect(dijkstra(adjacency, 0)).toEqual(all[0]);
      if (high === 1)
        expect(zeroOneBfs(adjacency as { to: number; weight: 0 | 1 }[][], 0)).toEqual(all[0]);

      const forward = edges.filter((e) => e.from < e.to);
      expect(
        dagShortestPaths(
          adjacency.map((a, u) => a.filter((e) => e.to > u)),
          0,
        ),
      ).toEqual(bellmanFord(n, forward, 0));

      const forest = kruskal(n, forward);
      expect(weightOf(boruvka(n, forward))).toBe(weightOf(forest));
      const smallest = Math.min(
        ...subsets(forward)
          .filter((s) => s.length === forest.length && kruskal(n, s).length === s.length)
          .map(weightOf),
      );
      expect(weightOf(forest)).toBe(smallest);
      if (forest.length === n - 1) {
        const both = forward.flatMap((e) => [e, { ...e, from: e.to, to: e.from }]);
        expect(weightOf(prim(list(n, (u) => both.filter((e) => e.from === u))))).toBe(smallest);
      }

      const capacity = list(n, (u) => list(n, (v) => (u !== v && random() < 0.5 ? int(0, 6) : 0)));
      const cuts = subsets(list(n - 2, (i) => i + 1)).map((inner) => {
        const side = [0, ...inner];
        return sum(side.flatMap((u) => capacity[u].filter((_, v) => !side.includes(v))));
      });
      expect(edmondsKarp(capacity, 0, n - 1)).toBe(Math.min(...cuts));

      const options = list(4, () => [0, 1, 2, 3].filter(() => random() < 0.4));
      const distinct = (a: number[]) => new Set(a).size === a.length;
      const valid = (pairs: [number, number][]) =>
        distinct(pairs.map(([u]) => u)) && distinct(pairs.map(([, v]) => v));
      const pairs = options.flatMap((vs, u) => vs.map((v): [number, number] => [u, v]));
      const matching = maximumMatching(options);
      expect(valid(matching)).toBe(true);
      for (const [u, v] of matching) expect(options[u]).toContain(v);
      if (pairs.length < 11)
        expect(matching).toHaveLength(
          Math.max(
            ...subsets(pairs)
              .filter(valid)
              .map((p) => p.length),
          ),
        );
    }
    const walls = list(4, () => list(5, () => false));
    expect(aStar(walls, [0, 0], [3, 4])).toHaveLength(8);
    walls.forEach((row, r) => (row[2] = r !== 3));
    expect(aStar(walls, [0, 0], [0, 4])).toHaveLength(11);
    walls[3][2] = true;
    expect(aStar(walls, [0, 0], [3, 4])).toBeNull();
  });

  it("sorting, searching and selecting", () => {
    const inPlace = (sort: (a: number[]) => void) => (a: number[]) => {
      const copy = [...a];
      sort(copy);
      return copy;
    };
    const sorts = [
      ...[bubbleSort, selectionSort, insertionSort, heapSort].map(inPlace),
      inPlace((a) => quickSort(a)),
      mergeSort,
      countingSort,
    ];
    for (const a of arrays) {
      const sorted = [...a].sort(ascending);
      for (const sort of sorts) expect(sort(a)).toEqual(sorted);
      const positive = a.map((x) => Math.abs(x) * 37);
      expect(radixSort(positive)).toEqual([...positive].sort(ascending));
      for (let t = -22; t <= 22; t++) {
        for (const search of [linearSearch, binarySearch, jumpSearch]) {
          const at = search(sorted, t);
          if (sorted.includes(t)) expect(sorted[at]).toBe(t);
          else expect(at).toBe(-1);
        }
        expect(lowerBound(sorted, t)).toBe(sorted.filter((x) => x < t).length);
        expect(upperBound(sorted, t)).toBe(sorted.filter((x) => x <= t).length);
      }
      const pairs = a.flatMap((x, i) => a.slice(i + 1).filter((y) => x > y));
      expect(countInversions(a)).toBe(pairs.length);
      a.forEach((_, k) => expect(quickSelect([...a], k + 1)).toBe(sorted[k]));
      const parts = a.flatMap((_, i) => a.slice(i).map((_, j) => sum(a.slice(i, i + j + 1))));
      if (a.length > 0) expect(maximumSubarray(a)).toBe(Math.max(...parts));
    }
  });

  it("strings and backtracking", () => {
    for (let trial = 0; trial < 200; trial++) {
      const [text, pattern] = [word(int(0, 20)), word(int(1, 5))];
      const expected = [...text].flatMap((_, i) => (text.startsWith(pattern, i) ? [i] : []));
      for (const search of [naiveSearch, kmpSearch, zSearch])
        expect(search(text, pattern)).toEqual(expected);
    }
    expect(new Set(subsets([1, 2, 3, 4]).map(String)).size).toBe(16);
    expect(new Set(permutations([1, 2, 3, 4]).map(String)).size).toBe(24);
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => nQueens(n).length)).toEqual([1, 0, 0, 2, 10, 4, 40]);
    const puzzle =
      "200080300060070084030500209000105408000000000402706000301007040720040060004010003";
    const board = list(9, (r) => list(9, (c) => Number(puzzle[9 * r + c])));
    expect(solveSudoku(board)).toBe(true);
    for (let i = 0; i < 9; i++) {
      const box = list(
        9,
        (k) => board[3 * Math.floor(i / 3) + Math.floor(k / 3)][3 * (i % 3) + (k % 3)],
      );
      for (const unit of [board[i], board.map((row) => row[i]), box])
        expect([...unit].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    }
    [...puzzle].forEach((c, i) => c !== "0" && expect(board.flat()[i]).toBe(Number(c)));
  });

  it("dynamic programming", () => {
    expect(list(9, fibonacci)).toEqual([0, 1, 1, 2, 3, 5, 8, 13, 21]);
    expect(list(9, (n) => fibonacciMemo(n))).toEqual(list(9, fibonacci));
    expect(list(6, climbingStairs)).toEqual([1, 1, 2, 3, 5, 8]);
    expect([coinChange([1, 3, 4], 6), coinChange([2], 3), coinChange([5], 0)]).toEqual([2, -1, 0]);
    expect([editDistance("kitten", "sitting"), editDistance("", "abc")]).toEqual([3, 3]);
    expect(uniquePaths(list(3, () => list(7, () => false)))).toBe(28);
    expect(uniquePaths(list(3, (r) => list(3, (c) => r === 1 && c === 1)))).toBe(2);
    expect(minimumPathSum([[1, 3, 1], [1, 5, 1], [4, 2, 1]])).toBe(7); // prettier-ignore
    expect(matrixChain([10, 30, 5, 60])).toEqual({ cost: 4500, order: "((A1 A2) A3)" });
    for (let trial = 0; trial < 60; trial++) {
      const values = list(int(1, 7), () => int(1, 12));
      const weights = values.map(() => int(1, 6));
      const indices = subsets(values.map((_, i) => i));
      const at = (a: number[], s: number[]) => sum(s.map((i) => a[i]));
      const chosen = knapsack(weights, values, 11);
      expect(chosen.value).toBe(
        Math.max(...indices.filter((s) => at(weights, s) <= 11).map((s) => at(values, s))),
      );
      expect(at(values, chosen.items)).toBe(chosen.value);
      expect(at(weights, chosen.items)).toBeLessThanOrEqual(11);
      expect(houseRobber(values)).toBe(
        Math.max(
          ...indices
            .filter((s) => s.every((i, k) => k === 0 || i - s[k - 1] > 1))
            .map((s) => at(values, s)),
        ),
      );
      expect(subsetSum(values, 17)).toBe(indices.some((s) => at(values, s) === 17));
      expect(canPartition(values)).toBe(indices.some((s) => 2 * at(values, s) === sum(values)));
      const rising = longestIncreasingSubsequence(values);
      const isRising = (a: number[]) => a.every((x, i) => i === 0 || a[i - 1] < x);
      const options = subsets(values).filter(isRising);
      expect(options.map(String)).toContain(String(rising));
      expect(rising).toHaveLength(Math.max(...options.map((s) => s.length)));

      const many = (w: number): number =>
        Math.max(0, ...weights.map((x, i) => (x <= w ? values[i] + many(w - x) : 0)));
      const packed = unboundedKnapsack(weights, values, 9);
      expect(packed.value).toBe(many(9));
      expect(at(values, packed.items)).toBe(packed.value);
      const rod = (n: number): number =>
        n === 0 ? 0 : Math.max(...list(n, (i) => values[i] + rod(n - i - 1)));
      const cut = cutRod(values);
      expect(cut.price).toBe(rod(values.length));
      expect(sum(cut.pieces)).toBe(values.length);
      const chain = (p: number[]): number =>
        p.length < 3
          ? 0
          : Math.min(
              ...list(
                p.length - 2,
                (k) =>
                  chain(p.slice(0, k + 2)) + chain(p.slice(k + 1)) + p[0] * p[k + 1] * p.at(-1)!,
              ),
            );
      expect(matrixChain([3, ...values]).cost).toBe(chain([3, ...values]));

      const [x, y] = [word(6, "abc"), word(6, "abc")];
      const parts = (s: string) => subsets([...s]).map((p) => p.join(""));
      const shared = parts(x).filter((p) => parts(y).includes(p));
      expect(shared).toContain(longestCommonSubsequence(x, y));
      expect(longestCommonSubsequence(x, y)).toHaveLength(Math.max(...shared.map((s) => s.length)));
      const mirrored = parts(x).filter((p) => p === [...p].reverse().join(""));
      expect(mirrored).toContain(longestPalindromicSubsequence(x));
      expect(longestPalindromicSubsequence(x)).toHaveLength(
        Math.max(...mirrored.map((s) => s.length)),
      );
    }
  });

  it("greedy algorithms", () => {
    for (let trial = 0; trial < 50; trial++) {
      const jobs = list(7, () => {
        const start = int(0, 12);
        return { start, end: start + int(1, 6), weight: int(1, 9) };
      }).sort((a, b) => a.end - b.end);
      const valid = subsets(jobs).filter((s) =>
        s.every((j, i) => i === 0 || s[i - 1].end <= j.start),
      );
      expect(weightedIntervalScheduling(jobs)).toBe(
        Math.max(...valid.map((s) => sum(s.map((j) => j.weight)))),
      );
      expect(intervalScheduling(jobs)).toHaveLength(Math.max(...valid.map((s) => s.length)));
      expect(intervalPartitioning(jobs)).toBe(
        Math.max(...list(20, (t) => jobs.filter((j) => j.start <= t && t < j.end).length)),
      );
      const tasks = list(4, () => ({ duration: int(1, 5), deadline: int(1, 12) }));
      const lateness = (order: typeof tasks) => {
        let time = 0;
        return Math.max(0, ...order.map((j) => (time += j.duration) - j.deadline));
      };
      expect(minimizeLateness(tasks)).toBe(Math.min(...permutations(tasks).map(lateness)));
    }
    const items = [[10, 60], [20, 100], [30, 120]].map(([weight, value]) => ({ weight, value })); // prettier-ignore
    expect(fractionalKnapsack(items, 50)).toBe(240);
    const codes = huffmanCodes("abracadabra");
    expect([..."abracadabra"].map((c) => codes.get(c)).join("")).toHaveLength(23);
    expect(huffmanCodes("aaa")).toEqual(new Map([["a", "0"]]));
    expect([farthestInFuture("ABCDABEABCDE", 3), farthestInFuture("AAAA", 1)]).toEqual([7, 1]);
  });

  it("linear structures", () => {
    const stack = new Stack<number>();
    expect(() => stack.pop()).toThrow();
    const queue = new CircularQueue<number>(3);
    const waiting: number[] = [];
    const single = new LinkedList<number>();
    let chain: number[] = [];
    const double = new DoublyLinkedList<number>();
    const nodes: Node<number>[] = [];
    const deque = new Deque<number>();
    const line: number[] = [];
    for (let i = 0; i < 500; i++) {
      const action = int(0, 5);
      stack.push(i);
      expect([stack.peek(), stack.size]).toEqual([i, 1]);
      expect(stack.pop()).toBe(i);

      if (waiting.length < 3 && action < 3) {
        queue.enqueue(i);
        waiting.push(i);
      } else if (waiting.length > 0) expect(queue.dequeue()).toBe(waiting.shift());
      expect(queue.size).toBe(waiting.length);

      const at = int(0, chain.length);
      if (action < 3) {
        single.insert(at, i);
        chain.splice(at, 0, i);
      } else if (at < chain.length) {
        single.delete(at);
        chain.splice(at, 1);
      } else {
        single.reverse();
        chain = chain.reverse();
      }
      expect([...single]).toEqual(chain);

      const index = int(0, Math.max(0, nodes.length - 1));
      if (action === 0 || nodes.length === 0) nodes.unshift(double.insertHead(i));
      else if (action === 1) nodes.push(double.insertTail(i));
      else if (action === 2) nodes.splice(index + 1, 0, double.insertAfter(nodes[index], i));
      else double.delete(nodes.splice(index, 1)[0]);
      const [forward, backward]: number[][] = [[], []];
      for (let node = double.head; node; node = node.next) forward.push(node.value);
      for (let node = double.tail; node; node = node.previous) backward.unshift(node.value);
      expect(forward).toEqual(nodes.map((n) => n.value));
      expect(backward).toEqual(forward);

      if (action === 0) line.unshift(i);
      if (action === 0) deque.pushFront(i);
      if (action === 1 || action === 2) line.push(i);
      if (action === 1 || action === 2) deque.pushBack(i);
      if (action === 3) expect(deque.popFront()).toBe(line.shift());
      if (action > 3) expect(deque.popBack()).toBe(line.pop());
      expect(deque.size).toBe(line.length);
    }
    expect(() => single.delete(chain.length)).toThrow();
  });

  it("trees, tables and sets", () => {
    let [plain, balanced]: [bst.Tree, avl.Node | null] = [null, null];
    const redBlack = new RedBlackTree();
    const keys = new Set<number>();
    const trie = new Trie();
    const table = new HashTable<number>();
    const map = new Map<string, number>();
    const checkAvl = (node: avl.Node | null): number => {
      if (!node) return 0;
      const [left, right] = [checkAvl(node.left), checkAvl(node.right)];
      expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
      return 1 + Math.max(left, right);
    };
    const inorder = (node: RedBlackNode | null): number[] =>
      node ? [...inorder(node.child[0]), node.key, ...inorder(node.child[1])] : [];
    const blackHeight = (node: RedBlackNode | null): number => {
      if (!node) return 1;
      for (const child of node.child)
        if (child) expect(child.parent === node && !(node.isRed && child.isRed)).toBe(true);
      const left = blackHeight(node.child[0]);
      expect(blackHeight(node.child[1])).toBe(left);
      return left + (node.isRed ? 0 : 1);
    };
    for (let i = 0; i < 1000; i++) {
      const key = int(0, 45);
      const text = word(int(1, 4));
      if (random() < 0.54) {
        plain = bst.insert(plain, key);
        balanced = avl.insert(balanced, key);
        redBlack.insert(key);
        keys.add(key);
        trie.insert(text);
        table.set(text, i);
        map.set(text, i);
      } else {
        plain = bst.remove(plain, key);
        balanced = avl.remove(balanced, key);
        redBlack.delete(key);
        keys.delete(key);
        expect(trie.delete(text)).toBe(map.has(text));
        expect(table.delete(text)).toBe(map.delete(text));
      }
      const sorted = [...keys].sort(ascending);
      expect(bst.inorder(plain)).toEqual(sorted);
      expect(bst.inorder(balanced)).toEqual(sorted);
      checkAvl(balanced);
      expect(inorder(redBlack.root)).toEqual(sorted);
      blackHeight(redBlack.root);
      expect([bst.contains(plain, key), redBlack.find(key) !== null]).toEqual(
        Array(2).fill(keys.has(key)),
      );
      expect(trie.withPrefix("")).toEqual([...map.keys()].sort());
      expect(trie.withPrefix("a")).toEqual([...map.keys()].filter((w) => w[0] === "a").sort());
      expect([trie.has(text), table.get(text), table.size]).toEqual([
        map.has(text),
        map.get(text),
        map.size,
      ]);
    }
    for (const a of arrays.filter((a) => a.length > 0)) {
      const heap = new MinHeap(a);
      heap.insert(3);
      expect(list(heap.size, () => heap.extractMin())).toEqual([...a, 3].sort(ascending));
      const values = [...a];
      const lowest = new SegmentTree(values, Math.min, Infinity);
      const totals = new FenwickTree(values);
      for (let i = 0; i < 8; i++) {
        const left = int(0, a.length - 1);
        const right = int(left, a.length - 1);
        const x = int(-20, 20);
        lowest.update(left, x);
        totals.add(left + 1, x - values[left]);
        values[left] = x;
        expect(lowest.query(left, right)).toBe(Math.min(...values.slice(left, right + 1)));
        expect(totals.rangeSum(left + 1, right + 1)).toBe(sum(values.slice(left, right + 1)));
      }
    }
    const sets = new UnionFind(6);
    expect([sets.union(0, 1), sets.union(1, 2), sets.union(0, 2)]).toEqual([true, true, false]);
    expect([sets.components, sets.find(0) === sets.find(2), sets.find(0) === sets.find(3)]).toEqual(
      [4, true, false],
    );
  });
});
