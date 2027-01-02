import type { AlgorithmContent } from "./types";

/** Graph algorithms added after the first set, string matching and backtracking. */
export const NETWORKS_AND_STRINGS = {
  boruvka: {
    problem:
      "Connect all vertices of an undirected weighted graph with the smallest possible total edge weight.",
    intuition:
      "Every island builds the cheapest bridge to another island, all at the same time. Joined islands then act as one. After a few rounds only one is left.",
    input:
      "An undirected graph with weights, which may be negative. In a disconnected graph the result is a forest with one tree per component.",
    strategy:
      "Start with every vertex as its own component. In each round, find for every component the cheapest edge that leaves it, then add all of these edges at once. Equal weights are decided by a fixed order of the edges, because otherwise two components could choose different edges and close a cycle.",
    example: [
      "With the edges AB 1, BC 4, CD 2 and AD 7, there are four components at first.",
      "A and B both choose AB. C and D both choose CD. Two components remain.",
      "Both choose BC with weight 4.",
      "The tree AB, CD, BC weighs 7.",
    ],
    time: "Every component joins at least one other, so the number of components halves in each round. That gives at most log₂ V rounds, and each round looks at all E edges.",
    space: "Union-Find and the cheapest edge of each component need O(V).",
    correctness: [
      [
        "Cut property",
        "The cheapest edge that leaves a component crosses the cut between that component and the rest. With a fixed tie order it is unique, so every minimum spanning tree for that order contains it.",
      ],
      [
        "No cycles",
        "In a cycle of chosen edges, each component would prefer the next edge to the previous one. Going around once would make an edge cheaper than itself.",
      ],
    ],
    mistakes: [
      "Breaking ties at random, which can create a cycle",
      "Adding an edge twice because both of its components chose it",
    ],
    edgeCases: [
      "A single vertex needs no edges",
      "The algorithm stops when no component has an outgoing edge, which handles disconnected graphs",
    ],
    applications: [
      "Parallel and distributed spanning tree computation, because the components work independently",
      "A first phase that shrinks a graph before Prim's algorithm",
    ],
  },
  "dag-shortest-path": {
    problem:
      "Find the shortest paths from a source vertex in a directed graph without cycles, even when weights are negative.",
    intuition:
      "In a list of tasks sorted so that arrows only point forward, everything that can influence a task has been handled before the task itself.",
    input: "A directed acyclic graph, a start vertex and optionally a destination to highlight.",
    strategy:
      "Sort the vertices topologically. Go through them in that order and relax every outgoing edge once. Vertices that the source cannot reach keep the distance infinity and are skipped.",
    example: [
      "Edges: A → B 3, A → C 6, B → C −4. The order is A, B, C.",
      "A gives B the distance 3 and C the distance 6.",
      "B improves C to 3 − 4 = −1.",
      "C has no outgoing edges. The distances are 0, 3 and −1.",
    ],
    time: "Sorting takes O(V + E), and each edge is relaxed exactly once.",
    space: "The order, distances and predecessors need O(V).",
    correctness: [
      [
        "Final when reached",
        "Every predecessor of u comes earlier in the order. By induction their distances are final, and their edges into u have been relaxed, so dist[u] is final when u is reached.",
      ],
    ],
    mistakes: [
      "Using a traversal order, such as breadth-first, instead of a topological order",
      "Relaxing edges out of vertices that are still at infinity",
    ],
    edgeCases: [
      "A cycle makes a topological order impossible, so the input is refused",
      "Vertices before the source in the order stay unreachable",
    ],
    applications: [
      "Critical paths in project plans, by negating the weights",
      "Dynamic programming, where the states and their dependencies form such a graph",
    ],
  },
  "edmonds-karp": {
    problem:
      "Send as much flow as possible from a source to a sink without exceeding the capacity of any edge.",
    intuition:
      "Water pipes of different width. As long as some route has room, send more along it. If an earlier route took a pipe that is needed elsewhere, some of its water can be redirected.",
    input:
      "A directed graph in which the weights are capacities of at least 0, a source and a different sink.",
    strategy:
      "Search for a path in the residual network with breadth-first search. An edge can be used forward while it has free capacity, and backward while it carries flow. Increase the flow along the path by its smallest residual capacity. Stop when the sink cannot be reached.",
    example: [
      "In the example, A → B → D → F is the first path. Its smallest capacity is 4.",
      "A → C → E → F adds 2.",
      "The third path goes from D back to B. It moves 4 units from B → D to B → E, and C → D takes their place.",
      "The flow is 10. The full edges A → B, C → E and D → F have the capacity 4 + 2 + 4 = 10.",
    ],
    time: "One search takes O(E). Distances in the residual network never shrink, so each edge is the bottleneck at most V/2 times. That gives O(V · E) searches.",
    space: "Flows and the search data need O(V + E).",
    correctness: [
      [
        "Conservation",
        "Along a path, every inner vertex receives and passes on the same amount, so inflow equals outflow at all vertices except source and sink.",
      ],
      [
        "Maximum flow and minimum cut",
        "At the end, let S be the vertices that are still reachable. All edges out of S are full and all edges into S are empty, so the flow equals the capacity of this cut. No flow can be larger than any cut, so the flow is maximal and the cut is minimal.",
      ],
    ],
    mistakes: [
      "Leaving out backward edges, which can end with a flow that is too small",
      "Choosing paths without care. With depth-first search the number of rounds can depend on the capacities",
    ],
    edgeCases: [
      "If the sink cannot be reached, the maximum flow is 0",
      "Edges with capacity 0 are never used",
    ],
    applications: [
      "Bipartite matching",
      "Image segmentation with minimum cuts",
      "Throughput in road and data networks",
    ],
  },
  "bipartite-matching": {
    problem:
      "In a graph with two sides, choose as many edges as possible so that no vertex is used twice.",
    intuition:
      "People look for a partner. When someone's only choice is taken, ask the partner there to move to another choice, and repeat this along the chain.",
    input:
      "An undirected graph that can be colored with two colors. The sides are determined automatically.",
    strategy:
      "Take the vertices of the left side one after the other. Try each neighbor: if it is free, match it. If it is taken, try to find another partner for its current match first. A vertex on the right side is asked at most once per search.",
    example: [
      "A can go with E or F, B only with E.",
      "A takes E.",
      "B wants E. A is asked to move and can take F.",
      "Now A–F and B–E are matched, which is the maximum of two pairs.",
    ],
    time: "Each of the V searches looks at every edge at most once. Hopcroft–Karp improves this to O(E · √V).",
    space: "The partner of each vertex and the visited marks need O(V), and so does the recursion.",
    correctness: [
      [
        "Augmenting paths",
        "A successful search flips an alternating path between two free vertices. Matched and unmatched edges change places, and there is one more matched edge than before.",
      ],
      [
        "Berge's theorem",
        "A matching is as large as possible exactly when no augmenting path exists. If a search from a vertex fails, later changes never make it succeed, so one attempt per vertex is enough.",
      ],
    ],
    mistakes: [
      "Matching greedily without letting partners move",
      "Keeping the visited marks between two searches",
    ],
    edgeCases: [
      "A graph with an odd cycle has no two sides, so it is refused",
      "Vertices without edges stay unmatched",
    ],
    applications: [
      "Assigning people to tasks they are qualified for",
      "Course and room assignment",
      "A minimum vertex cover of a bipartite graph, by Kőnig's theorem",
    ],
  },

  "naive-string-matching": {
    problem: "Find every position at which a pattern occurs in a text.",
    intuition:
      "Lay the pattern under the text, compare, and move it one place to the right. Repeat to the end.",
    input: "A text of up to 28 characters and a pattern of up to 10. Upper and lower case differ.",
    strategy:
      "For each start position, compare the characters from left to right. Stop at the first difference. If all agree, report the position.",
    example: [
      "Text abcab, pattern ab.",
      "At 0, a and b agree: a match.",
      "At 1 and 2, the first character differs.",
      "At 3, both agree: a second match.",
    ],
    time: "There are n − m + 1 positions with up to m comparisons. Random text differs early, which gives O(n) on average. A text like aaaa…a with the pattern aaa…b needs the full O(n · m).",
    space: "Only two indices, apart from the list of matches.",
    correctness: [
      [
        "Exhaustive",
        "Every possible start is checked, and a match is reported only after all m characters agreed.",
      ],
    ],
    mistakes: [
      "Checking start positions after n − m, which reads past the end",
      "Jumping behind a match, which misses overlapping ones",
    ],
    edgeCases: [
      "A pattern longer than the text is refused",
      "Occurrences may overlap, for example aa in aaa",
    ],
    applications: [
      "Short patterns and texts, where its simplicity wins",
      "A reference for testing faster algorithms",
    ],
  },
  "knuth-morris-pratt": {
    problem: "Find every occurrence of a pattern in linear time, also in the worst case.",
    intuition:
      "After a mismatch, the characters that agreed are already known. If the matched part ends the way it begins, that ending can serve as a new beginning.",
    input: "A text of up to 28 characters and a pattern of up to 10.",
    strategy:
      "First compute for each prefix of the pattern its longest border: a proper prefix that is also a suffix. During the search, a mismatch after j characters sets j to the border of those j characters. The position in the text never moves back.",
    example: [
      "The pattern abab has the borders 0, 0, 1, 2.",
      "In the text abac…, the characters aba agree and the fourth differs.",
      "The border of aba is a, so the comparison continues after one matched character.",
      "a b a c: now b is compared with c. They differ too, and the border of a is empty.",
    ],
    time: "Each comparison either moves forward in the text or shortens the current match. A match cannot be shortened more often than it grew, so there are at most 2n comparisons. The table takes at most 2m.",
    space: "One border length per pattern character.",
    correctness: [
      [
        "Invariant",
        "j is always the length of the longest prefix of the pattern that ends at the current text position.",
      ],
      [
        "No match is skipped",
        "An occurrence between the old and the new alignment would require a longer border than the longest one.",
      ],
    ],
    mistakes: [
      "Setting j to 0 after a full match, which misses overlapping occurrences",
      "Reading the border of j instead of j − 1 characters, an off-by-one error",
    ],
    edgeCases: [
      "A pattern with different characters only has borders of length 0",
      "A pattern like aaaa has long borders and many overlapping matches",
    ],
    applications: [
      "Searching in streams, because the text is read once and only forward",
      "Finding the period of a string from its last border",
    ],
  },
  "z-algorithm": {
    problem:
      "For every position of a string, find how many characters from there agree with the start of the string. This also solves pattern matching.",
    intuition:
      "Once a stretch is known to be a copy of the beginning, the answers inside it can be copied from the beginning as well.",
    input:
      "A text of up to 28 characters and a pattern of up to 10. They are joined by a separator.",
    strategy:
      "Keep the window [L, R) with the largest right end that agrees with a prefix. Inside the window, start with the value known from the mirrored position, limited by the window. Then compare further characters. Wherever Z equals the length of the pattern, there is a match.",
    example: [
      "Pattern ab and text aab give the string ab#aab.",
      "Z at the first a of the text is 1, because b differs from a.",
      "Z at the second a is 2, the length of the pattern.",
      "So the pattern occurs at position 1 of the text.",
    ],
    time: "Every successful comparison moves the right end of the window forward, and each position has at most one failed comparison. The total is linear.",
    space: "The joined string and its Z values.",
    correctness: [
      [
        "Copied values",
        "Inside the window the string equals its own beginning, so Z there agrees with the mirrored value as long as it stays within the window.",
      ],
      [
        "Separator",
        "No Z value can exceed the pattern length, because the separator occurs only once.",
      ],
    ],
    mistakes: [
      "Copying a value that reaches beyond the window without comparing further",
      "Choosing a separator that occurs in the text",
    ],
    edgeCases: [
      "Z at index 0 is the whole length by definition and is left out",
      "In a string of equal characters the window covers everything",
    ],
    applications: [
      "Pattern matching",
      "Counting how often each prefix occurs",
      "Finding repetitions and periods in strings",
    ],
  },

  "subset-generation": {
    problem: "List all subsets of a set.",
    intuition:
      "Walk past the elements with a bag. At each one, decide to take it or leave it. Every sequence of decisions gives one subset.",
    input: "Up to 5 different numbers, which already produce 32 subsets.",
    strategy:
      "Recurse over the elements. At element i, first add it and handle the rest, then remove it and handle the rest again. When all elements are decided, report the current choice.",
    example: [
      "For {1, 2}: take 1, take 2 gives {1, 2}.",
      "Leave 2 gives {1}.",
      "Take 1 back. Take 2 gives {2}.",
      "Leave 2 gives the empty set.",
    ],
    time: "The decision tree has 2ⁿ leaves, and copying a subset takes up to n.",
    space: "The recursion is n deep, and the current choice has at most n elements.",
    correctness: [
      [
        "Each subset once",
        "A subset corresponds to exactly one sequence of n yes-or-no decisions, and every sequence is tried.",
      ],
    ],
    mistakes: [
      "Saving the current list without copying it, so that all results end up the same",
      "Forgetting to remove an element before the second branch",
    ],
    edgeCases: [
      "The empty set has one subset, itself",
      "Equal numbers would produce equal subsets",
    ],
    applications: ["Brute force for knapsack and subset problems", "Generating test cases"],
  },
  "permutation-generation": {
    problem: "List every order in which the elements can be arranged.",
    intuition:
      "Fill seats from left to right. Each free person can sit in the next seat. After trying one, ask them to stand up and try the next.",
    input: "Up to 4 different numbers, which already have 24 orders.",
    strategy:
      "For the next position, try each unused element: mark it as used, continue with the following position, and then release it again.",
    example: [
      "For {1, 2, 3}, place 1, then 2, then 3: the order 1 2 3.",
      "Take back 3 and 2, and place 3, then 2: 1 3 2.",
      "Go on with 2 and 3 in front.",
      "That gives 3 · 2 · 1 = 6 orders.",
    ],
    time: "There are n! orders, and copying each takes n.",
    space: "The recursion is n deep, and the marks need n entries.",
    correctness: [
      [
        "Each order once",
        "At every position all unused elements are tried exactly once, so each order is reached by exactly one path.",
      ],
    ],
    mistakes: [
      "Not releasing an element after the recursive call",
      "Using this for more than about ten elements: 10! is already 3,628,800",
    ],
    edgeCases: ["One element has one order", "Equal elements would produce repeated orders"],
    applications: [
      "Small instances of the traveling salesperson problem",
      "Checking greedy orders by brute force",
    ],
  },
  "n-queens": {
    problem: "Place n queens on an n × n board so that no two share a row, a column or a diagonal.",
    intuition:
      "Set one queen per row. As soon as a row offers no safe square, the mistake was made earlier, so move the previous queen.",
    input: "A board size from 1 to 8. All solutions can be listed up to size 6.",
    strategy:
      "Go row by row. Try each column and check the queens above. Place the queen if the square is safe, and continue with the next row. If that fails, remove the queen and try the next column.",
    example: [
      "On a 4 × 4 board, put a queen in row 1, column 1.",
      "Row 2 allows column 3, but then row 3 has no safe square.",
      "Column 4 in row 2 leads to a dead end in row 4.",
      "With the first queen in column 2, the columns 2, 4, 1, 3 work.",
    ],
    time: "There are at most n choices, then n − 1, and so on, which bounds the search by n!. Checking diagonals early removes most branches, but growth stays exponential.",
    space: "One column per row.",
    correctness: [
      [
        "Nothing is missed",
        "A branch is abandoned only when two queens already attack each other. Adding queens cannot repair that.",
      ],
    ],
    mistakes: [
      "Checking only columns and forgetting one of the two diagonals",
      "Filling the whole board first and checking only at the end",
    ],
    edgeCases: [
      "Boards of size 2 and 3 have no solution",
      "Size 6 has only 4 solutions, fewer than size 5 with 10",
    ],
    applications: [
      "A standard example of constraint satisfaction",
      "Benchmarks for search and pruning techniques",
    ],
  },
  sudoku: {
    problem:
      "Fill the empty squares so that every row, column and box contains each digit exactly once.",
    intuition:
      "Look for the square with the fewest possibilities. If only one digit fits, it is certain. Otherwise guess, and erase the guess if it leads to a contradiction.",
    input:
      "A 9 × 9 or 4 × 4 puzzle with 0 for empty squares. The given digits must not contradict each other.",
    strategy:
      "Choose the empty square with the fewest candidates. Write each candidate in turn and solve the rest. If no candidate works, erase the square and return to the previous decision.",
    example: [
      "In a 4 × 4 puzzle, a row contains 1, 2 and 3. Only 4 fits in its last square.",
      "Writing it removes 4 from the column and the box.",
      "That can leave another square with one candidate.",
      "If a square has none, the last guess is taken back.",
    ],
    time: "In the worst case every empty square has up to nine choices. The fewest-candidates rule makes typical puzzles quick, but it does not change the worst case.",
    space: "The recursion is as deep as the number of empty squares.",
    correctness: [
      [
        "Complete search",
        "The chosen square must hold some digit in every solution, and all digits that do not contradict the board are tried.",
      ],
      [
        "Valid result",
        "A digit is written only if it appears nowhere else in its row, column and box, so a full board obeys all rules.",
      ],
    ],
    mistakes: [
      "Not erasing a digit after a failed branch",
      "Accepting puzzles whose given digits already break a rule",
    ],
    edgeCases: [
      "A puzzle can have no solution, which is reported after all branches failed",
      "With several solutions, the first one found is shown",
      "Very hard puzzles can exceed the limit of recorded steps",
    ],
    applications: [
      "Constraint satisfaction, such as timetables",
      "An exercise in choosing a good search order",
    ],
  },
} as const satisfies Record<string, AlgorithmContent>;
