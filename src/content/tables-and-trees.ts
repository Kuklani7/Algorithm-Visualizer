import type { AlgorithmContent } from "./types";

/** Dynamic programming and data structures added after the first set. */
export const TABLES_AND_TREES = {
  "unbounded-knapsack": {
    problem:
      "Choose items for a knapsack with limited capacity so that their total value is as large as possible. Each item may be taken any number of times.",
    intuition:
      "For every capacity, ask which item could be packed last. What remains is a smaller knapsack that has already been solved.",
    input: "Up to 8 items with whole weights and values, and a capacity of up to 30.",
    strategy:
      "Fill a table over the capacities from 0 upward. The best value for w is the best over all items that fit: the value of the item plus the entry for w minus its weight. Remember the choice to list the items later.",
    example: [
      "Items: weight 2 for 3, weight 3 for 5. Capacity 7.",
      "DP[2] = 3 and DP[3] = 5. DP[4] = 6 with two small items.",
      "DP[5] = 8, DP[6] = 10 and DP[7] = 11.",
      "The choices for 7 are weights 2, 2 and 3.",
    ],
    time: "W capacities times n items. W is a number and not a length, so this is pseudo-polynomial.",
    space: "One value and one choice per capacity.",
    correctness: [
      [
        "Optimal substructure",
        "Remove one item from an optimal packing of w. The rest must be optimal for the remaining capacity, because a better rest would improve the whole.",
      ],
      [
        "Repetition",
        "The entry for w minus the weight may already contain the same item, which is exactly what unlimited use means.",
      ],
    ],
    mistakes: [
      "Using this order of loops for the 0/1 version, where each item exists once",
      "Choosing by value per weight alone, which can leave capacity unused",
    ],
    edgeCases: ["With capacity 0 nothing fits", "Capacity may be left over when no item fits"],
    applications: [
      "Cutting material from stock",
      "Choosing among packages that can be bought repeatedly",
    ],
  },
  "rod-cutting": {
    problem: "Cut a rod of length n into pieces so that the total price of the pieces is largest.",
    intuition:
      "Decide the length of the first piece. The rest is a shorter rod with a known best price.",
    input:
      "Up to 12 prices. The first is the price of a piece of length 1, the second of length 2.",
    strategy:
      "Compute the best price for lengths 1, 2, 3 and so on. For each length, try every first piece and add the best price of the rest. Store the piece that won.",
    example: [
      "Prices 1, 5, 8, 9 for the lengths 1 to 4.",
      "Length 2: selling it whole gives 5, two pieces give 2.",
      "Length 3: whole gives 8, 1 + 2 gives 6.",
      "Length 4: whole gives 9, but 2 + 2 gives 10.",
    ],
    time: "1 + 2 + … + n first pieces are tried, which is O(n²).",
    space: "Two entries per length.",
    correctness: [
      [
        "Optimal substructure",
        "After the first piece is fixed, the rest of an optimal solution must itself be optimal.",
      ],
    ],
    mistakes: [
      "Cutting off the piece with the best price per unit first, which is not always optimal",
      "Recursion without a table, which takes O(2ⁿ)",
    ],
    edgeCases: ["Not cutting at all can be best", "Different cuts can have the same price"],
    applications: [
      "Cutting stock such as pipes or paper",
      "An introduction to the unbounded knapsack",
    ],
  },
  "partition-equal-subset-sum": {
    problem:
      "Decide whether a list of positive integers can be split into two parts with equal sums.",
    intuition:
      "If one part reaches half of the total, the other part is automatically the other half. So only one sum has to be reached.",
    input: "Up to 8 positive integers, at most 15 each.",
    strategy:
      "If the total is odd, the answer is no. Otherwise keep the set of sums that can be reached. For each number, add it to all reachable sums, going from large to small so that it is used only once.",
    example: [
      "1, 5, 11, 5 have the total 22, so the goal is 11.",
      "After 1 and 5, the sums 0, 1, 5 and 6 can be reached.",
      "The number 11 reaches 11 directly.",
      "The parts are {11} and {1, 5, 5}.",
    ],
    time: "n numbers times S + 1 sums, where S is half of the total. This is pseudo-polynomial.",
    space: "One entry per sum.",
    correctness: [
      [
        "Invariant",
        "After the first i numbers, an entry is true exactly if some subset of them has that sum.",
      ],
      [
        "Direction",
        "Going downward, every entry is computed from values that do not include the current number yet.",
      ],
    ],
    mistakes: [
      "Going through the sums upward, which uses a number more than once",
      "Forgetting the case of an odd total",
    ],
    edgeCases: [
      "One number alone can never be split",
      "A number larger than half makes it impossible",
    ],
    applications: ["Dividing work between two machines", "Fair division"],
  },
  "matrix-chain-multiplication": {
    problem:
      "Find the order of multiplying a chain of matrices that needs the fewest scalar multiplications.",
    intuition:
      "The result does not depend on the parentheses, but the cost does. Some multiplication happens last and splits the chain into two shorter chains.",
    input:
      "The dimensions p. Matrix i has p[i − 1] rows and p[i] columns, so 5 numbers describe 4 matrices.",
    strategy:
      "Solve all chains of length 2, then length 3 and so on. For each chain, try every position of the last multiplication and keep the cheapest.",
    example: [
      "A1 is 10×30, A2 is 30×5, A3 is 5×60.",
      "(A1 A2) A3 costs 10·30·5 + 10·5·60 = 4500.",
      "A1 (A2 A3) costs 30·5·60 + 10·30·60 = 27000.",
      "The first order is six times cheaper.",
    ],
    time: "There are about n²/2 chains with up to n split positions each.",
    space: "Two triangular tables for cost and split.",
    correctness: [
      [
        "Optimal substructure",
        "For a fixed last multiplication, its cost is fixed. Both sides can then be minimized independently.",
      ],
      ["Order", "Longer chains only use shorter ones, which are already complete."],
    ],
    mistakes: [
      "Filling the table row by row, which reads entries that do not exist yet",
      "Mixing up the indices of matrices and dimensions",
    ],
    edgeCases: ["One matrix costs nothing", "For two matrices there is only one order"],
    applications: [
      "Evaluating products in numerical software",
      "Join orders in databases, which have the same structure",
    ],
  },
  "longest-palindromic-subsequence": {
    problem:
      "Find the longest subsequence of a word that reads the same forward and backward. The characters need not be adjacent.",
    intuition:
      "If the first and the last character are equal, they can enclose the best solution of the inside. If not, at least one of them is not needed.",
    input: "A word with up to 14 characters.",
    strategy:
      "Solve substrings from short to long. With equal ends, add 2 to the solution of the inside. Otherwise take the better of leaving out the first or the last character. Follow the choices back to build the palindrome.",
    example: [
      "In the word abca, the ends a and a are equal.",
      "The inside bc has different ends, and b or c alone gives 1.",
      "The answer is 2 + 1 = 3.",
      "One solution is aba, another is aca.",
    ],
    time: "One step for each of the n²/2 substrings.",
    space: "A triangular table. Two rows are enough if only the length is needed.",
    correctness: [
      [
        "Case distinction",
        "With equal ends, some longest solution uses both of them. With different ends, no palindrome can use both as its outer pair, so one can be dropped.",
      ],
    ],
    mistakes: [
      "Confusing it with the longest palindromic substring, which must be connected",
      "Reading an inside that is empty, for substrings of length 2",
    ],
    edgeCases: ["Every single character is a palindrome", "There can be several longest solutions"],
    applications: [
      "Folding structures in RNA, in a simplified form",
      "The fewest deletions that turn a word into a palindrome",
    ],
  },

  "doubly-linked-list": {
    problem:
      "Store a sequence that can be read in both directions and changed at both ends in constant time.",
    intuition:
      "A line of people who each hold hands with both neighbors. Anyone can leave, and the two neighbors join hands.",
    input: "Whole numbers. This view shows up to 12 nodes. Duplicates are allowed.",
    strategy:
      "Each node has pointers to the next and the previous node. The list remembers head and tail. Every insertion or removal changes the pointers of both neighbors.",
    example: [
      "In 12 ⇄ 7 ⇄ 25, remove 7.",
      "Its pointers lead to 12 and 25.",
      "12 points forward to 25, and 25 points back to 12.",
      "No search for the previous node was needed.",
    ],
    time: "Changes at a known node take O(1). Reaching index i takes at most n/2 steps, because the walk starts at the nearer end.",
    space: "Two pointers per node, one more than in a singly linked list.",
    correctness: [
      [
        "Invariant",
        "If a.next is b, then b.prev is a. The head has no previous node and the tail no next one. Every operation restores this.",
      ],
    ],
    mistakes: [
      "Updating only one of the two directions",
      "Forgetting to move head or tail when an end is removed",
    ],
    edgeCases: [
      "Removing the only node leaves head and tail empty",
      "Inserting into an empty list sets both",
    ],
    applications: ["LRU caches, combined with a hash table", "Undo history and browser tabs"],
    operations: [
      ["Insert or delete at an end", "O(1)", "O(1)"],
      ["Insert or delete at index i", "O(n)", "O(n)"],
      ["Delete a known node", "O(1)", "O(1)"],
      ["Read backward", "O(n)", "O(n)"],
    ],
  },
  deque: {
    problem: "Add and remove values at both ends of a sequence in constant time.",
    intuition: "A line of people where both the front and the back are open.",
    input: "Whole numbers. This view has 8 slots. Duplicates are allowed.",
    strategy:
      "Store the values in a circular array together with the index of the front and the size. Adding at the front moves the front one slot back, and adding at the back uses the slot behind the last value. Indices wrap around at the ends.",
    example: [
      "Capacity 4, front at 0, containing 7 and 3.",
      "Push 5 at the front: the slot before 0 is 3, so the front is now 3.",
      "In order, the deque contains 5, 7, 3, stored in the slots 3, 0, 1.",
      "Pop at the back removes 3.",
    ],
    time: "Every operation computes one index. An array that doubles when full keeps this as an amortized cost.",
    space: "The capacity of the array.",
    correctness: [
      [
        "Invariant",
        "The i-th value is at index (front + i) mod capacity. Every operation changes only front, size and one slot.",
      ],
    ],
    mistakes: [
      "Using the remainder of a negative number, which is negative in many languages",
      "Storing front and back without the size, so that full and empty look the same",
    ],
    edgeCases: [
      "Adding to a full deque is an overflow",
      "With one value, front and back are the same slot",
    ],
    applications: ["Maximum of a sliding window", "0-1 BFS", "Work stealing between threads"],
    operations: [
      ["Push front or back", "O(1)", "O(1)"],
      ["Pop front or back", "O(1)", "O(1)"],
      ["Peek", "O(1)", "O(1)"],
    ],
  },
  "red-black-tree": {
    problem: "Keep a binary search tree balanced while keys are inserted and deleted.",
    intuition:
      "Black nodes form a perfectly balanced skeleton. Red nodes are extra nodes in between, and two of them may never follow each other.",
    input: "Whole numbers as keys. Duplicates are not stored. This view shows up to 24 nodes.",
    strategy:
      "Insert as in a binary search tree and color the new node red. If its parent is red as well, recolor when the uncle is red, and rotate when it is black. When a black node is deleted, one side is missing a black node. Recoloring and rotating at the sibling restores it.",
    example: [
      "Insert 10, 20 and 30. The 10 becomes the black root and 20 a red child.",
      "30 is red below the red 20, and there is no uncle, which counts as black.",
      "Rotate 10 to the left: 20 becomes the black root with the red children 10 and 30.",
      "Insert 40: the parent 30 and the uncle 10 are red, so both become black.",
    ],
    time: "The height is at most 2 · log₂(n + 1). An insertion needs at most two rotations and a deletion at most three. Recoloring can move up to the root.",
    space: "One color per node, for which one bit is enough.",
    correctness: [
      [
        "Height",
        "If every path has b black nodes, the tree has at least 2ᵇ − 1 nodes. Red nodes at most double the path length, so the height is at most 2 · log₂(n + 1).",
      ],
      [
        "Insertion",
        "A new red node changes no black count. Only the red rule can break, and each step either repairs it or moves the conflict two levels up.",
      ],
    ],
    mistakes: [
      "Forgetting to color the root black at the end",
      "Treating missing children as red. They count as black",
      "Copying the color together with the key when a successor replaces a node",
    ],
    edgeCases: [
      "Deleting a red node needs no repair",
      "Deleting the last node leaves an empty tree",
    ],
    applications: [
      "TreeMap in Java and std::map in common C++ libraries",
      "Schedulers and memory management in operating systems",
    ],
    operations: [
      ["Search", "O(log n)", "O(log n)"],
      ["Insert", "O(log n)", "O(log n)"],
      ["Delete", "O(log n)", "O(log n)"],
    ],
  },
  "segment-tree": {
    problem:
      "Answer questions about ranges of an array, such as their sum or minimum, while single values keep changing.",
    intuition:
      "Store the answers for halves, quarters and so on. Every range can be put together from a few of these prepared blocks.",
    input: "1 to 12 numbers, and the choice of sum, minimum or maximum.",
    strategy:
      "The root covers the whole array, and each node splits its range in two halves. A query uses a node as a whole when it lies inside the wanted range, ignores it when it lies outside, and asks both children otherwise. An update recomputes the nodes on one path to the root.",
    example: [
      "The array is 5, 3, 8, 6. The root stores 22, its children 8 and 14.",
      "Query the sum of positions 1 to 3.",
      "The right child [2..3] lies inside and gives 14. From the left child only position 1 counts, with 3.",
      "The answer is 17.",
    ],
    time: "On each level at most two nodes are only partly covered, so a query visits O(log n) nodes. An update changes one node per level. Building takes O(n).",
    space: "Fewer than 2n nodes. An implementation with indices 2v and 2v + 1 usually reserves 4n.",
    correctness: [
      [
        "Invariant",
        "Each node stores the combined value of its range. An update restores this from the leaf upward.",
      ],
      [
        "Disjoint parts",
        "The nodes used in a query do not overlap and together cover exactly the wanted range. Combining them is allowed because the operation is associative.",
      ],
    ],
    mistakes: [
      "Returning 0 for a range outside when computing a minimum",
      "Mixing inclusive and exclusive range ends",
    ],
    edgeCases: [
      "With one value, the tree is a single leaf",
      "A query for the whole array uses only the root",
    ],
    applications: [
      "Range minimum queries",
      "Counting problems in computational geometry",
      "With lazy propagation, changing whole ranges",
    ],
    operations: [
      ["Build", "O(n)", "O(n)"],
      ["Range query", "O(log n)", "O(log n)"],
      ["Set a value", "O(log n)", "O(log n)"],
    ],
  },
  "fenwick-tree": {
    problem:
      "Compute prefix sums of an array whose values change, with little memory and little code.",
    intuition:
      "Every index is responsible for a block whose length is its lowest 1 bit. A prefix is a chain of such blocks, one for each 1 bit of its length.",
    input: "1 to 12 numbers. Positions start at 1.",
    strategy:
      "For a prefix sum, add tree[i] and remove the lowest 1 bit of i, until i is 0. For an addition at i, change tree[i] and add the lowest 1 bit, until i is past the end.",
    example: [
      "For the prefix up to 6, which is 110 in binary, start with tree[6]. It covers 5 and 6.",
      "Removing the lowest bit gives 4, and tree[4] covers 1 to 4.",
      "Removing it again gives 0. Two additions were enough.",
      "Adding to position 3 changes tree[3], tree[4] and tree[8].",
    ],
    time: "i has at most log₂ n + 1 bits, and every step removes or carries one of them.",
    space: "One array with as many entries as the input.",
    correctness: [
      [
        "Blocks fit together",
        "tree[i] covers the last lowbit(i) values up to i. The next index i − lowbit(i) ends directly before that block.",
      ],
      [
        "Updates reach all blocks",
        "The indices i, i + lowbit(i) and so on are exactly those whose blocks contain position i.",
      ],
    ],
    mistakes: [
      "Starting at index 0, which never ends because its lowest bit is 0",
      "Using it for a range minimum. Unlike sums, a minimum cannot be subtracted",
    ],
    edgeCases: ["A range from 1 needs only one prefix sum", "Negative values are allowed"],
    applications: ["Counting inversions", "Cumulative frequencies, for example in compression"],
    operations: [
      ["Build", "O(n)", "O(n)"],
      ["Prefix or range sum", "O(log n)", "O(log n)"],
      ["Add to a value", "O(log n)", "O(log n)"],
    ],
  },
} as const satisfies Record<string, AlgorithmContent>;
