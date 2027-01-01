import type { AlgorithmContent } from "./types";

export const OPTIMIZATION = {
  fibonacci: {
    problem:
      "Compute the n-th Fibonacci number, where F(0) = 0, F(1) = 1 and F(n) = F(n − 1) + F(n − 2).",
    intuition:
      "The recursive definition asks the same questions again and again. Writing each answer down once removes all the repeated work.",
    input:
      "A number n. The naive method is limited to small n, because its number of calls grows exponentially.",
    strategy:
      "Compare three methods. Naive recursion follows the definition. Memoization adds a cache to the recursion. Tabulation fills a table from the bottom up.",
    example: [
      "Naively, F(5) calls F(3) twice, F(2) three times and F(1) five times.",
      "With memoization, F(3) is computed once, and the second request reads it from the cache.",
      "Tabulation computes 0, 1, 1, 2, 3, 5 from left to right.",
    ],
    time: "Memoization and tabulation compute each of the n values once. The naive recursion makes 2 · F(n + 1) − 1 calls, which grows like 1.618ⁿ.",
    space:
      "The cache or table holds n + 1 values, and the recursion is n levels deep. Tabulation can keep only the last two values and then needs O(1).",
    correctness: [
      [
        "Overlapping subproblems",
        "There are only n + 1 different subproblems, so storing them turns exponential into linear work.",
      ],
      ["Order", "Tabulation goes upwards, so both smaller values are ready when they are needed."],
    ],
    mistakes: [
      "Passing a new cache to each call, so that nothing is remembered",
      "Overflow: F(47) no longer fits in a signed 32-bit integer",
    ],
    edgeCases: ["n = 0 and n = 1 are base cases"],
    applications: [
      "The standard introduction to dynamic programming",
      "Analyzing AVL trees, whose sparsest shapes follow this recurrence",
    ],
  },
  "climbing-stairs": {
    problem: "Count the ways to climb n stairs if each move climbs 1 or 2 stairs.",
    intuition:
      "The last move to stair i came from stair i − 1 or from stair i − 2. These two groups do not overlap, so their counts add up.",
    input: "The number of stairs n.",
    strategy:
      "Let ways(i) be the number of ways to reach stair i. Then ways(i) = ways(i − 1) + ways(i − 2), starting with ways(0) = ways(1) = 1.",
    example: [
      "ways(2) = 1 + 1 = 2: one double move or two single moves.",
      "ways(3) = 2 + 1 = 3.",
      "ways(4) = 3 + 2 = 5.",
    ],
    time: "One addition per stair.",
    space: "The table holds n + 1 values. Only the last two are needed, so O(1) is possible.",
    correctness: [
      [
        "Case distinction",
        "Every way ends with exactly one last move, so splitting by that move counts each way once.",
      ],
    ],
    mistakes: [
      "Setting ways(0) = 0; there is one way to stay at the bottom, which is to do nothing",
      "Counting sets of moves in place of sequences",
    ],
    edgeCases: ["n = 0 has one way", "The counts grow exponentially and overflow for large n"],
    applications: [
      "Counting tilings and similar arrangements",
      "A model for many counting recurrences",
    ],
  },
  "house-robber": {
    problem:
      "Choose numbers from a list so that no two are neighbors and their sum is as large as possible.",
    intuition:
      "At each house there are two choices: skip it and keep the best total so far, or take it and add the best total from two houses back.",
    input: "A list of nonnegative amounts.",
    strategy:
      "Let best(i) be the best total for the first i houses. Then best(i) = max(best(i − 1), best(i − 2) + value(i)).",
    example: [
      "Take 2, 7, 9, 3, 1.",
      "The best totals are 2, then 7, then max(7, 2 + 9) = 11.",
      "For 3: max(11, 7 + 3) = 11. For 1: max(11, 11 + 1) = 12.",
      "The choice is 2 + 9 + 1 = 12.",
    ],
    time: "One comparison per house.",
    space:
      "The table allows the choice to be reconstructed. For the total alone, two values are enough.",
    correctness: [
      [
        "Optimal substructure",
        "If the last house is taken, the rest must be an optimal choice among the houses up to i − 2. If it is skipped, the rest must be optimal up to i − 1.",
      ],
    ],
    mistakes: [
      "Taking every second house, which fails for 5, 1, 1, 5",
      "Greedily taking the largest value first, which fails for 4, 5, 4",
    ],
    edgeCases: ["No houses: total 0", "One house: take it", "Equal totals allow several choices"],
    applications: [
      "Selecting activities with a required pause between them",
      "Maximum-weight independent sets on paths",
    ],
  },
  knapsack: {
    problem:
      "Choose items with weights and values so that the total weight stays within a capacity and the total value is as large as possible. Each item can be taken once.",
    intuition:
      "Decide item by item. For each possible capacity, either leave the item, or take it and fill the capacity that is left in the best way.",
    input: "Up to 8 items with positive weights, and a capacity.",
    strategy:
      "Let DP[i][w] be the best value using the first i items within capacity w. It is the maximum of DP[i − 1][w] and value(i) + DP[i − 1][w − weight(i)].",
    example: [
      "Items (weight, value): (1, 1), (3, 4), (4, 5), (5, 7). The capacity is 7.",
      "With the first two items, DP[2][7] = 5.",
      "With item 3, DP[3][7] = max(5, 5 + DP[2][3]) = 5 + 4 = 9.",
      "Item 4 offers 7 + DP[3][2] = 8, so the best value stays 9 with items 2 and 3.",
    ],
    time: "The table has n · W cells, and each takes constant time. This is pseudo-polynomial: W counts as a number, but takes only log W bits to write down.",
    space:
      "The full table is needed to walk back through the choices. For the value alone, one row is enough if it is filled from right to left.",
    correctness: [
      [
        "Optimal substructure",
        "In an optimal choice that contains item i, the other items must be an optimal choice for the remaining capacity. Otherwise a better one could replace them.",
      ],
    ],
    mistakes: [
      "Filling a single row from left to right, which allows an item to be taken several times",
      "Taking items by value per weight, which is only optimal if items can be split",
    ],
    edgeCases: [
      "Capacity 0 leaves everything behind",
      "Items heavier than the capacity are never taken",
    ],
    applications: [
      "Choosing projects within a budget",
      "Loading cargo",
      "Cutting stock with little waste",
    ],
  },
  "longest-common-subsequence": {
    problem:
      "Find the longest sequence of characters that appears in both strings in the same order, not necessarily next to each other.",
    intuition:
      "Compare the last characters. If they match, they can both be used. If not, at least one of them is not needed.",
    input: "Two short strings. Upper and lower case count as different.",
    strategy:
      "Let DP[i][j] be the answer for the first i and j characters. On a match it is DP[i − 1][j − 1] + 1, otherwise the larger of DP[i − 1][j] and DP[i][j − 1].",
    example: [
      "Take AGCAT and GACTA.",
      "Each match extends the result for both shorter prefixes by one.",
      "The last cell holds 3.",
      "Walking back from it recovers a common subsequence such as ACA. Others of length 3 exist, for example GCT.",
    ],
    time: "One constant-time step for each of the m · n pairs of prefixes.",
    space: "The full table is needed for the walk back. For the length alone, two rows are enough.",
    correctness: [
      [
        "Optimal substructure",
        "If the last characters match, some longest common subsequence ends with them. If they differ, a common subsequence cannot use both as its last character, so one can be dropped.",
      ],
    ],
    mistakes: [
      "Confusing it with the longest common substring, whose characters must be adjacent",
      "Mixing up string index i − 1 and table index i",
    ],
    edgeCases: [
      "An empty string gives length 0",
      "Several longest answers can exist; ties go upwards here",
    ],
    applications: [
      "File comparison tools such as diff",
      "Comparing DNA sequences",
      "Merging versions of a document",
    ],
  },
  "longest-increasing-subsequence": {
    problem: "Find the longest subsequence whose values strictly increase.",
    intuition:
      "Every increasing subsequence ends somewhere. The best one ending at i extends the best one that ends at an earlier, smaller value.",
    input: "A list of whole numbers. Equal values cannot follow each other in the result.",
    strategy:
      "For each i, look at all j < i with A[j] < A[i], take the longest length found there and add 1. Store the predecessor to rebuild the answer.",
    example: [
      "Take 10, 9, 2, 5, 3, 7, 101, 18.",
      "10, 9 and 2 start with length 1. 5 and 3 both extend 2, for length 2.",
      "7 extends 5, for length 3, and 101 extends 7, for length 4.",
      "The result is 2, 5, 7, 101.",
    ],
    time: "All pairs j < i are compared. A version with binary search over the smallest possible endings takes O(n log n).",
    space: "One length and one predecessor per value.",
    correctness: [
      [
        "Optimal substructure",
        "Removing the last value of a longest subsequence ending at i leaves a longest one ending at its predecessor. Otherwise a longer one could be extended.",
      ],
    ],
    mistakes: [
      "Returning the length at the last position in place of the maximum over all positions",
      "Using ≤, which allows equal values",
    ],
    edgeCases: [
      "In a decreasing list, the answer has length 1",
      "An empty list gives an empty answer",
    ],
    applications: [
      "Patience sorting",
      "Finding the largest set of files that need not move when sorting",
      "Aligning matching sections of genomes",
    ],
  },
  "edit-distance": {
    problem:
      "Find the fewest single-character insertions, deletions and replacements that turn one string into another.",
    intuition:
      "Look at the last characters. If they are equal, nothing needs to be done for them. If not, the last edit was one of three kinds, and each leaves a smaller problem.",
    input: "Two short strings. Every edit costs 1.",
    strategy:
      "Let DP[i][j] be the distance between the first i and j characters. On a match it is DP[i − 1][j − 1]. Otherwise it is 1 plus the smallest of the three neighbors.",
    example: [
      "Take kitten and sitting.",
      "Replace k by s, replace e by i, and insert g.",
      "The distance is 3. The table shows that no shorter sequence of edits exists.",
    ],
    time: "One constant-time step for each pair of prefixes.",
    space:
      "The full table is needed to recover the edits. For the distance alone, two rows are enough.",
    correctness: [
      [
        "Optimal substructure",
        "The edits can be ordered from left to right. Without the last one, they must be an optimal solution for the shorter prefixes.",
      ],
      [
        "Base cases",
        "Turning i characters into nothing takes i deletions, and the reverse takes i insertions.",
      ],
    ],
    mistakes: [
      "Starting the first row and column with 0",
      "Adding 1 even when the characters match",
    ],
    edgeCases: [
      "If one string is empty, the distance is the length of the other",
      "Equal strings have distance 0",
    ],
    applications: [
      "Spelling correction",
      "Searching with typing errors",
      "Comparing DNA sequences",
    ],
  },
  "coin-change": {
    problem:
      "Pay an amount with the fewest coins when each kind of coin is available without limit.",
    intuition:
      "The last coin was one of the available kinds. Whichever it was, the rest must also be paid with as few coins as possible.",
    input: "A list of coin values and an amount.",
    strategy:
      "Let fewest(a) be the answer for amount a. Then fewest(a) = 1 + the smallest fewest(a − c) over all coins c ≤ a, with fewest(0) = 0.",
    example: [
      "Take coins 1, 3 and 4 and the amount 6.",
      "fewest(1) to fewest(5) are 1, 2, 1, 1, 2.",
      "For 6: coin 4 leaves 2, for 3 coins. Coin 3 leaves 3, for 2 coins.",
      "The answer is 3 + 3. Always taking the largest coin would give 4 + 1 + 1.",
    ],
    time: "Every amount up to A tries each of the c coins.",
    space: "One value per amount, and one more to remember the coin that was used.",
    correctness: [
      [
        "Optimal substructure",
        "Removing one coin from a best payment for a leaves a best payment for the smaller amount. Otherwise it could be replaced by a better one.",
      ],
    ],
    mistakes: [
      "Trusting the greedy method, which works only for some coin systems",
      "Forgetting that some amounts cannot be paid at all",
    ],
    edgeCases: ["Amount 0 needs 0 coins", "With coins 2 and 4, no odd amount can be paid"],
    applications: [
      "Vending machines and cash registers",
      "Any problem about reaching a total with the fewest steps",
    ],
  },
  "subset-sum": {
    problem: "Decide whether some of the given numbers add up exactly to a target.",
    intuition:
      "Go through the numbers one at a time and keep track of all sums that are possible so far. A new number either stays out or shifts an earlier sum.",
    input: "Up to a few nonnegative whole numbers and a target.",
    strategy:
      "Let DP[i][s] tell whether the first i numbers can make s. It is true if DP[i − 1][s] is true, or if DP[i − 1][s − A[i]] is.",
    example: [
      "Take 3, 34, 4, 12, 5, 2 and the target 9.",
      "With 3 alone, the sums 0 and 3 are possible. 34 is too large to help.",
      "With 4, the sums 0, 3, 4 and 7 are possible.",
      "With 5, the sum 9 = 4 + 5 becomes possible.",
    ],
    time: "One constant-time step per cell. This is pseudo-polynomial in the target. The general problem is NP-complete.",
    space:
      "The full table is needed to find the numbers. For the yes-or-no answer, one row is enough.",
    correctness: [
      [
        "Case distinction",
        "A subset with sum s either contains number i, so that the rest makes s − A[i], or it does not.",
      ],
    ],
    mistakes: [
      "Filling a single row from left to right, which uses a number several times",
      "Applying the table to negative numbers without shifting the sums",
    ],
    edgeCases: [
      "Target 0 is always possible with the empty subset",
      "Zeros in the list never hurt",
    ],
    applications: [
      "Splitting work into two equal parts",
      "Balancing loads",
      "A classic starting point for NP-completeness proofs",
    ],
  },
  "unique-paths": {
    problem:
      "Count the paths from the top-left to the bottom-right cell of a grid with walls, moving only right or down.",
    intuition:
      "A path enters a cell from above or from the left. The number of paths to a cell is the sum of those two counts.",
    input: "A grid. Click cells to add or remove walls.",
    strategy:
      "Fill the grid row by row. A wall counts 0. Any other cell counts the paths of its upper and left neighbors.",
    example: [
      "Without walls, the first row and first column hold only ones.",
      "The cell in row 1, column 1 gets 1 + 1 = 2.",
      "The cell to its right gets 1 + 2 = 3.",
      "In a 3 × 3 grid, the last cell gets 6. A wall in the middle reduces this to 2.",
    ],
    time: "One addition per cell.",
    space: "The visualization keeps the full table. One row is enough to compute the count.",
    correctness: [
      [
        "Case distinction",
        "The last move of a path came either from above or from the left, so no path is missed or counted twice.",
      ],
    ],
    mistakes: [
      "Filling the first row with ones past a wall; everything behind it is unreachable",
      "Forgetting the case in which the start or goal is a wall",
    ],
    edgeCases: [
      "If the start or the goal is a wall, the count is 0",
      "Without walls, the count is a binomial coefficient",
    ],
    applications: ["Counting lattice paths in combinatorics", "Robot movement on a grid"],
  },
  "minimum-path-sum": {
    problem:
      "Find the cheapest path from the top-left to the bottom-right cell of a grid of costs, moving only right or down.",
    intuition:
      "The cheapest way into a cell continues the cheaper of the ways to its two predecessors.",
    input: "A grid of nonnegative costs.",
    strategy:
      "Let best(r, c) be the cost of the cell plus the smaller of best(r − 1, c) and best(r, c − 1). Walk back from the goal to find the path.",
    example: [
      "Take the rows 1 3 1, 1 5 1 and 4 2 1.",
      "The first row adds up to 1, 4, 5 and the first column to 1, 2, 6.",
      "The middle cell costs 5 + min(4, 2) = 7.",
      "The last cell gets 1 + min(6, 8) = 7, along 1, 3, 1, 1, 1.",
    ],
    time: "One comparison per cell.",
    space: "The table is needed to walk back. One row is enough for the sum.",
    correctness: [
      [
        "Optimal substructure",
        "The part of a cheapest path before its last cell is itself a cheapest path to that predecessor.",
      ],
    ],
    mistakes: [
      "Always stepping to the cheaper neighbor, which can lead into an expensive region",
      "Treating the first row and column like inner cells",
    ],
    edgeCases: [
      "In a single row or column there is only one path",
      "Several paths can share the smallest sum",
    ],
    applications: [
      "Seam carving, which resizes images",
      "Planning routes across terrain when only two directions are allowed",
    ],
  },
  "weighted-interval-scheduling": {
    problem:
      "Choose intervals that do not overlap so that their total weight is as large as possible.",
    intuition:
      "Sort by finishing time and decide about the last interval. If it is taken, everything that overlaps it is out, and the rest is a smaller problem of the same kind.",
    input:
      "Intervals with a start, an end and a positive weight. One may start exactly when another ends.",
    strategy:
      "Let p(j) be the number of intervals that end by the start of interval j. Then OPT(j) = max(OPT(j − 1), weight(j) + OPT(p(j))).",
    example: [
      "In the example, interval d runs from 3 to 9 with weight 8, and a ends at 3.",
      "Taking d gives 8 + OPT(1) = 8 + 3 = 11, which beats 9 without it.",
      "f starts at 9, so taking it gives 5 + 11 = 16.",
      "The best choice is a, d and f.",
    ],
    time: "Sorting costs O(n log n), and each p(j) takes one binary search.",
    space: "One value for each prefix of the sorted list.",
    correctness: [
      [
        "Optimal substructure",
        "An optimal choice either leaves out interval j, or contains it together with an optimal choice among the intervals that end before j starts.",
      ],
    ],
    mistakes: [
      "Using the greedy rule for unweighted intervals, which ignores weights",
      "Sorting by start but computing p(j) as if sorted by end",
    ],
    edgeCases: [
      "If all intervals overlap, the heaviest one wins",
      "Intervals that touch do not overlap",
    ],
    applications: [
      "Accepting the most valuable bookings",
      "Scheduling jobs on one machine",
      "Planning ad slots",
    ],
  },
  "interval-scheduling": {
    problem: "Choose as many intervals as possible so that no two overlap.",
    intuition:
      "Finishing early leaves the most room for the rest. So take the interval that ends first, drop what overlaps it, and repeat.",
    input: "Intervals with a start and an end. One may start exactly when another ends.",
    strategy:
      "Sort by finishing time. Go through the list and accept every interval that starts at or after the end of the last accepted one.",
    example: [
      "In the example, the interval from 1 to 4 ends first and is accepted.",
      "The next ones start before 4 and are rejected, until the interval from 4 to 7.",
      "After 7, the interval from 8 to 11 fits.",
      "Three intervals are the best possible.",
    ],
    time: "Sorting dominates. The scan is linear.",
    space: "The sorted copy of the list.",
    correctness: [
      [
        "Greedy stays ahead",
        "After each step, the greedy choice has finished no later than any other valid choice with the same number of intervals. So whenever another choice can go on, the greedy one can too.",
      ],
      [
        "Exchange argument",
        "The first interval of an optimal choice can be replaced by the one that ends first without creating an overlap.",
      ],
    ],
    mistakes: [
      "Sorting by start time or by length; both have simple counterexamples",
      "Rejecting intervals that only touch",
    ],
    edgeCases: [
      "Identical intervals: only one can be chosen",
      "With weights, this rule fails; use weighted interval scheduling",
    ],
    applications: [
      "Booking one room for as many meetings as possible",
      "Planning observations with one telescope",
    ],
  },
  "interval-partitioning": {
    problem:
      "Assign all intervals to rooms so that no two in the same room overlap, using as few rooms as possible.",
    intuition:
      "Handle intervals in the order they start. Reuse a room that is free by then, and open a new one only if every room is busy.",
    input: "Intervals with a start and an end. A room is free again as soon as its interval ends.",
    strategy:
      "Sort by start time. Keep the rooms in a priority queue by the time they become free. If the earliest one is free, reuse it. Otherwise open a new room.",
    example: [
      "In the example, two intervals start at time 0 and need two rooms.",
      "A third starts at 1 while both are busy, so it gets a third room.",
      "The one that starts at 3 reuses the room that became free at 3.",
      "All other intervals fit as well. Three rooms are enough.",
    ],
    time: "Sorting takes O(n log n), and each interval costs O(log n) in the priority queue.",
    space: "One queue entry per room and one assignment per interval.",
    correctness: [
      [
        "Lower bound",
        "The depth is the largest number of intervals that overlap at one time. No schedule can use fewer rooms.",
      ],
      [
        "The bound is reached",
        "A new room is opened only if all d rooms are busy at that moment. Then d + 1 intervals overlap, so the number of rooms never exceeds the depth.",
      ],
    ],
    mistakes: [
      "Sorting by end time",
      "Filling one room completely before opening the next, which can waste rooms",
    ],
    edgeCases: ["Intervals that touch can share a room", "Without overlaps, one room is enough"],
    applications: [
      "Assigning lectures to classrooms",
      "Assigning flights to gates",
      "Allocating registers in compilers",
    ],
  },
  "fractional-knapsack": {
    problem: "Fill a knapsack of limited capacity with the greatest value when items can be split.",
    intuition:
      "Every unit of capacity should earn as much as possible, so use the items with the highest value per weight first.",
    input: "Items with weight and value, and a capacity.",
    strategy:
      "Sort by value per weight. Take whole items as long as they fit, then a fraction of the next one.",
    example: [
      "Items (weight, value): (10, 60), (20, 100), (30, 120). The capacity is 50.",
      "The ratios are 6, 5 and 4.",
      "Take the first two completely, for 160 at weight 30.",
      "Fill the last 20 units with 2/3 of the third item, for 80 more. The total is 240.",
    ],
    time: "Sorting dominates. The scan is linear.",
    space: "The sorted copy of the list.",
    correctness: [
      [
        "Exchange argument",
        "If a solution leaves some of a better-ratio item behind while it uses a worse one, exchanging equal weights of the two increases the value. So an optimal solution uses the best ratios first.",
      ],
    ],
    mistakes: [
      "Using the same rule when items cannot be split; the example would then give 160, but 220 is possible",
      "Sorting by value or by weight alone",
    ],
    edgeCases: ["If everything fits, take everything", "Equal ratios can be taken in any order"],
    applications: [
      "Mixing materials",
      "Investing in divisible assets",
      "Upper bounds for branch and bound on the 0/1 problem",
    ],
  },
  "huffman-coding": {
    problem:
      "Give every character a binary code so that the encoded text is as short as possible and can be decoded without separators.",
    intuition:
      "Rare characters can afford long codes. Joining the two rarest ones again and again pushes them to the bottom of the tree, where codes are longest.",
    input: "A text. Every distinct character gets a code.",
    strategy:
      "Put one leaf per character in a priority queue by frequency. Remove the two smallest nodes, join them under a new parent with the sum of their frequencies, and repeat until one tree is left. Left is 0 and right is 1.",
    example: [
      "In abracadabra, a occurs 5 times, b and r twice, c and d once.",
      "Join c and d to a node of 2.",
      "Joining the other rare characters gives a node of 6, which finally joins a.",
      "The character a gets a 1-bit code, all others 3 bits: 5 · 1 + 6 · 3 = 23 bits.",
    ],
    time: "Counting takes O(n). The k − 1 merges cost O(log k) each.",
    space: "The tree has 2k − 1 nodes. The encoded text is proportional to n.",
    correctness: [
      ["Prefix-free", "Characters are only at leaves, so no code is the beginning of another."],
      [
        "Exchange argument",
        "In some optimal tree, the two rarest characters are siblings at the deepest level: swapping them there never makes the text longer. Joining them leaves the same problem with one character less.",
      ],
    ],
    mistakes: [
      "Forgetting that the decoder needs the code table too",
      "Giving a text with one distinct character an empty code",
    ],
    edgeCases: [
      "A single distinct character gets the code 0",
      "Ties can produce different trees with the same total length",
    ],
    applications: ["DEFLATE, used by ZIP and PNG", "JPEG and MP3, as the last step"],
  },
  "minimize-lateness": {
    problem: "Order jobs on one machine so that the largest lateness is as small as possible.",
    intuition: "Do first what is due first. Length does not matter.",
    input: "Jobs with a duration and a deadline. The machine starts at time 0 and never idles.",
    strategy:
      "Sort by deadline and run the jobs without gaps. Lateness is the finishing time minus the deadline, and tardiness is the lateness if positive and 0 otherwise.",
    example: [
      "Take three jobs (duration, deadline): (3, 6), (2, 8), (4, 9).",
      "Run in this order, they finish at 3, 5 and 9.",
      "The lateness values are −3, −3 and 0, so no job is late.",
      "Starting with the longest job would finish the first one at 7, one unit late.",
    ],
    time: "Sorting dominates.",
    space: "The sorted copy of the list.",
    correctness: [
      [
        "Exchange argument",
        "If a schedule runs a job directly before one with an earlier deadline, swap them. The job that now comes later finishes when the other one did before, and its deadline is later, so the largest lateness does not grow. Repeating this leads to deadline order.",
      ],
      ["No gaps", "Removing idle time lets every later job finish earlier."],
    ],
    mistakes: [
      "Sorting by duration, or by deadline minus duration",
      "Expecting the rule to minimize the number of late jobs, which is a different problem",
    ],
    edgeCases: [
      "Equal deadlines can be in any order",
      "A negative maximum lateness means that every job is early",
    ],
    applications: [
      "Production planning",
      "Real-time systems, where the rule is called earliest deadline first",
      "Planning assignments",
    ],
  },
  "offline-caching": {
    problem:
      "A cache holds k items and the future requests are known. Decide what to evict so that as few requests as possible miss.",
    intuition:
      "Evict the item that will not be needed for the longest time. Every other item would cause a miss earlier.",
    input: "A sequence of requests, separated by spaces, and a capacity.",
    strategy:
      "On a hit, do nothing. On a miss with a full cache, evict the item whose next use is farthest in the future. Items that are never used again go first.",
    example: [
      "Take the requests a, b, c, b, d and later a, with capacity 3.",
      "a, b and c miss and fill the cache.",
      "b is a hit.",
      "For d, compare the next uses of a, b and c and evict the one that is needed last.",
    ],
    time: "Each miss looks up the next use of k items. The visualization scans the remaining requests for it, which adds up to O(n² + n · k). Precomputed next uses reduce this.",
    space: "Only the cache is stored, besides the requests themselves.",
    correctness: [
      [
        "Exchange argument",
        "Any schedule can be changed step by step to agree with farthest-in-future without extra misses: before the kept item is needed, the other schedule must also have fetched something it is missing.",
      ],
    ],
    mistakes: [
      "Evicting the item used least often, or the oldest one",
      "Expecting to use the rule in a running system, which does not know the future",
    ],
    edgeCases: [
      "If the distinct items fit in the cache, only the first request of each misses",
      "With capacity 1, every change of item is a miss",
    ],
    applications: [
      "A benchmark for real policies such as LRU",
      "Register allocation, where future uses are known",
      "Prefetching with known access patterns",
    ],
  },
} as const satisfies Record<string, AlgorithmContent>;
