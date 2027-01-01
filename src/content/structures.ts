import type { AlgorithmContent } from "./types";

export const STRUCTURES = {
  stack: {
    problem: "Store values so that the one added last is the first one removed.",
    intuition: "A pile of plates: you add to the top and take from the top.",
    input: "Whole numbers. This view shows 10 slots. Duplicates are stored like any other value.",
    strategy:
      "Keep the values in an array and remember the index of the top. Pushing moves the top up, popping moves it down. Nothing else is touched.",
    example: [
      "Push 4, 8 and 15. The top is 15.",
      "Pop returns 15, and the top is 8 again.",
      "Peek returns 8 and leaves it in place.",
    ],
    time: "Each operation changes one slot and one index. With an array that grows by doubling, push is O(1) amortized.",
    space: "One slot per value.",
    correctness: [
      [
        "Invariant",
        "The values from index 0 to the top are the ones that were pushed but not popped, in the order they were pushed.",
      ],
    ],
    mistakes: [
      "Popping or peeking without checking for an empty stack",
      "Expecting to reach values below the top",
    ],
    edgeCases: [
      "Popping from an empty stack is an underflow",
      "Pushing onto a full fixed-size stack is an overflow",
    ],
    applications: [
      "Function calls",
      "Undo",
      "Matching brackets and evaluating expressions",
      "Depth-first search without recursion",
    ],
    operations: [
      ["Push", "O(1)", "O(1)"],
      ["Pop", "O(1)", "O(1)"],
      ["Peek", "O(1)", "O(1)"],
      ["Clear", "O(1)", "O(1)"],
    ],
  },
  queue: {
    problem: "Store values so that the one added first is the first one removed.",
    intuition: "A line at a counter: people join at the rear and are served at the front.",
    input:
      "Whole numbers. This view shows a circular buffer with 10 slots. Duplicates are allowed.",
    strategy:
      "Remember the front index and the size. The rear is computed from both, modulo the capacity, so freed slots at the beginning are used again.",
    example: [
      "Enqueue 7, 3 and 9. The front is 7 and the rear is 9.",
      "Dequeue returns 7, and the front moves to 3. No value is shifted.",
      "After the last slot, the rear continues at index 0.",
    ],
    time: "Each operation changes one slot and one index.",
    space: "One slot per position of the buffer.",
    correctness: [
      [
        "Invariant",
        "The stored values are at front, front + 1, … , front + size − 1, all modulo the capacity, in order of arrival.",
      ],
    ],
    mistakes: [
      "Removing from the start of an ordinary array, which shifts everything in O(n)",
      "Not being able to tell a full buffer from an empty one when only two indices are stored",
    ],
    edgeCases: [
      "Removing from an empty queue is an underflow",
      "The rear can be at a smaller index than the front",
    ],
    applications: [
      "Breadth-first search",
      "Print and task queues",
      "Buffers between a producer and a consumer",
    ],
    operations: [
      ["Enqueue", "O(1)", "O(1)"],
      ["Dequeue", "O(1)", "O(1)"],
      ["Peek", "O(1)", "O(1)"],
      ["Clear", "O(1)", "O(1)"],
    ],
  },
  "linked-list": {
    problem:
      "Store a sequence in which values can be inserted and removed by changing pointers instead of moving values.",
    intuition:
      "A treasure hunt: each stop tells you only where the next one is. Adding a stop means changing one hint.",
    input: "Whole numbers. This view shows up to 12 nodes. Duplicates are allowed.",
    strategy:
      "Every node stores a value and a pointer to the next node. The list remembers only the head. To change the list at index i, walk to node i − 1 and rewire its pointer.",
    example: [
      "In 12 → 7 → 25, insert 18 at index 2.",
      "Walk to node 1, which holds 7.",
      "Point the new node at 25 first, and then point 7 at the new node.",
      "The list is 12 → 7 → 18 → 25.",
    ],
    time: "Changing pointers takes O(1), but reaching index i takes i steps. Only operations at the head avoid the walk.",
    space: "One node per value, each with a pointer.",
    correctness: [
      [
        "Insertion order",
        "Setting the new node's pointer first keeps the rest of the list reachable at every moment.",
      ],
      [
        "Reversal invariant",
        "In each step, prev is the head of the reversed part and cur is the head of the untouched part. Together they contain every node.",
      ],
    ],
    mistakes: [
      "Overwriting a pointer before saving where it led, which loses the rest of the list",
      "Forgetting to update the head when the first node changes",
    ],
    edgeCases: [
      "An empty list, whose head points to nothing",
      "Inserting at the end, at index n",
      "Deleting the only node",
    ],
    applications: [
      "Chains in hash tables",
      "Stacks and queues without a fixed size",
      "Free lists in memory allocators",
    ],
    operations: [
      ["Insert at head", "O(1)", "O(1)"],
      ["Insert at tail", "O(n)", "O(n)"],
      ["Insert at index", "O(n)", "O(n)"],
      ["Delete at index", "O(n)", "O(n)"],
      ["Search", "O(n)", "O(n)"],
      ["Reverse", "O(n)", "O(n)"],
    ],
  },
  "binary-search-tree": {
    problem: "Store keys in sorted order so that searching, inserting and deleting are all fast.",
    intuition:
      "Binary search as a data structure. At every node, smaller keys are to the left and larger ones to the right.",
    input:
      "Whole numbers. This view shows up to 24 nodes. A key that exists already is not inserted again.",
    strategy:
      "Every operation walks down from the root and turns left or right by comparing keys. Deletion has three cases: a leaf, a node with one child, and a node with two children, which is replaced by its inorder successor.",
    example: [
      "Insert 50, 30, 70, 20 and 40.",
      "Searching for 40 goes left at 50 and right at 30.",
      "Deleting 20 removes a leaf.",
      "Deleting 50 has two children: its successor 70 takes its place.",
    ],
    time: "Each operation follows one path from the root, so it costs O(h). Random insertions give a height of O(log n). Sorted insertions give a chain of height n.",
    space: "One node per key.",
    correctness: [
      [
        "Search tree property",
        "Everything in the left subtree of a node is smaller, and everything in the right subtree is larger. A search can therefore ignore one side.",
      ],
      [
        "Successor",
        "The successor is the smallest key on the right. It is larger than everything on the left and smaller than everything else on the right. It has no left child, so removing it is an easy case.",
      ],
    ],
    mistakes: [
      "Checking only the direct children when validating the property",
      "Forgetting the right child of the successor",
      "Inserting sorted data and expecting O(log n)",
    ],
    edgeCases: ["An empty tree", "Deleting the root", "Duplicate keys, which need a defined rule"],
    applications: [
      "Sorted maps and sets, usually in a balanced version",
      "Range queries",
      "Expression trees use the same traversals",
    ],
    operations: [
      ["Search", "O(log n)", "O(n)"],
      ["Insert", "O(log n)", "O(n)"],
      ["Delete", "O(log n)", "O(n)"],
      ["Minimum, maximum", "O(log n)", "O(n)"],
      ["Traversals", "O(n)", "O(n)"],
    ],
  },
  "avl-tree": {
    problem:
      "Keep a binary search tree balanced so that every operation is guaranteed to take logarithmic time.",
    intuition:
      "After each change, look for the first ancestor that leans too far to one side and rotate it upright.",
    input:
      "Whole numbers. This view shows up to 24 nodes. A key that exists already is not inserted again.",
    strategy:
      "Store the height of every node. After an insertion or deletion, walk back up. Where the heights of two subtrees differ by 2, perform a single rotation if the outer grandchild is taller, and a double rotation if the inner one is.",
    example: [
      "Insert 10, 20 and 30. Node 10 now has balance −2.",
      "The extra height is on the outer right side, so rotate 10 to the left.",
      "20 becomes the root, with 10 and 30 as children.",
      "Inserting 10, 30, 20 needs a right-left double rotation and gives the same tree.",
    ],
    time: "The height is at most about 1.44 log₂ n. An insertion needs at most one single or double rotation. A deletion may rotate at every level. Each rotation is O(1).",
    space: "One node per key, including its height.",
    correctness: [
      [
        "Rotations keep the order",
        "The three subtrees of a rotation stay in the same left-to-right order, so the inorder sequence does not change.",
      ],
      [
        "Height bound",
        "The sparsest AVL tree of height h has N(h) = N(h − 1) + N(h − 2) + 1 nodes. This grows like the Fibonacci numbers, so h is O(log n).",
      ],
    ],
    mistakes: [
      "Updating the heights of the two rotated nodes in the wrong order: the lower one comes first",
      "Using a single rotation for the inner case, which moves the imbalance to the other side",
      "Stopping after the first rotation of a deletion",
    ],
    edgeCases: [
      "Rotations at the root change the root",
      "On deletion, the taller child can be balanced itself, which counts as the outer case",
    ],
    applications: [
      "In-memory indexes with many lookups",
      "Sorted sets and maps",
      "Any place where the worst case of a plain search tree is not acceptable",
    ],
    operations: [
      ["Search", "O(log n)", "O(log n)"],
      ["Insert", "O(log n)", "O(log n)"],
      ["Delete", "O(log n)", "O(log n)"],
    ],
  },
  "binary-heap": {
    problem:
      "Always have the smallest (or largest) value at hand while values are added and removed.",
    intuition:
      "Full sorting is more than is needed. It is enough that every parent comes before its children, which puts the extreme value at the root.",
    input:
      "Whole numbers and a choice between min-heap and max-heap. This view shows up to 15 values. Duplicates are allowed.",
    strategy:
      "Store a complete binary tree in an array. A new value starts at the end and rises while it beats its parent. After an extraction, the last value moves to the root and sinks to its place.",
    example: [
      "Insert 1 into the min-heap 2, 4, 3.",
      "1 goes to index 3 and swaps with its parent 4.",
      "It then swaps with 2 and becomes the root: 1, 2, 3, 4.",
      "Extracting returns 1, moves 4 to the root and lets it sink.",
    ],
    time: "The tree has ⌊log₂ n⌋ + 1 levels, and a value moves at most once per level. Building bottom-up costs O(n), because half of the nodes are leaves and only few can sink far.",
    space: "One array slot per value. No pointers are needed.",
    correctness: [
      [
        "Heap order",
        "Swapping a value with its parent can break the order only between that parent's new position and the level above, so one path repairs everything.",
      ],
      [
        "Building",
        "When index i is sifted down, both of its subtrees are heaps already, so afterwards the subtree of i is one too.",
      ],
    ],
    mistakes: [
      "Assuming that the array is sorted",
      "Swapping with the wrong child: it must be the smaller one in a min-heap",
      "Building top-down with insertions, which takes O(n log n)",
    ],
    edgeCases: [
      "Extracting from an empty heap",
      "Extracting the last value",
      "Equal values can come out in any order",
    ],
    applications: [
      "Priority queues in Dijkstra's and Prim's algorithms",
      "Heap sort",
      "Event simulations",
      "Finding the k largest values",
    ],
    operations: [
      ["Insert", "O(1)", "O(log n)"],
      ["Extract root", "O(log n)", "O(log n)"],
      ["Read root", "O(1)", "O(1)"],
      ["Build heap", "O(n)", "O(n)"],
      ["Heapify index", "O(log n)", "O(log n)"],
    ],
  },
  trie: {
    problem:
      "Store words so that looking one up, or finding all words with a given beginning, does not depend on how many words there are.",
    intuition:
      "Words that start alike share the beginning of their path. Reading a word means following one link per letter.",
    input: "Words of lowercase letters. Inserting a word twice changes nothing.",
    strategy:
      "Each node stands for a prefix and has one link per possible next letter. A mark shows where a word ends. Deleting removes the mark and then every node that no other word needs.",
    example: [
      "Insert car, cart and care. All three share the path c, a, r.",
      "Searching for ca finds a node, but it has no mark, so ca is not a word.",
      "Deleting cart removes only the node t.",
      "The prefix ca still finds car and care.",
    ],
    time: "One step per letter. Listing all words with a prefix also takes time proportional to the size of the subtree.",
    space: "At most one node per letter of all words, and fewer when prefixes are shared.",
    correctness: [
      [
        "Invariant",
        "A word is stored exactly when its path exists and its last node is marked. Every leaf is marked, because deletion removes branches that lead to no word.",
      ],
    ],
    mistakes: [
      "Treating every path as a word and forgetting the end marks",
      "Deleting nodes that are part of another word",
    ],
    edgeCases: [
      "A word that is the beginning of another word",
      "Deleting a word that is not stored",
      "Searching for the empty prefix lists everything",
    ],
    applications: [
      "Autocomplete",
      "Spell checkers",
      "Routing tables, which look for the longest matching prefix",
    ],
    operations: [
      ["Insert", "O(L)", "O(L)"],
      ["Search", "O(L)", "O(L)"],
      ["Prefix search", "O(L + size of the subtree)", "O(L + size of the subtree)"],
      ["Delete", "O(L)", "O(L)"],
    ],
  },
  "hash-table": {
    problem: "Store values under keys so that finding a key takes constant time on average.",
    intuition:
      "Compute from the key itself where it belongs. If two keys land in the same place, keep both in a short list.",
    input:
      "Short text keys with whole numbers as values. You can set the initial number of buckets. Inserting an existing key replaces its value.",
    strategy:
      "A hash function turns the key into a bucket number. Each bucket holds a chain of entries. When the load factor, entries divided by buckets, exceeds 0.75, the number of buckets doubles and every entry is placed again.",
    example: [
      "Insert ann with 5 buckets. The character codes add up to 97 + 110 + 110 = 317.",
      "317 mod 5 = 2, so ann goes to bucket 2.",
      "nan has the same letters and the same sum, so it collides and joins the chain.",
      "Searching for nan compares only the entries of bucket 2.",
    ],
    time: "With a good hash function, chains have an average length of at most 0.75, so operations take O(1) on average. If all keys collide, they take O(n). Resizing costs O(n), but happens so rarely that insertion is O(1) amortized.",
    space: "One entry per key and one chain per bucket.",
    correctness: [
      [
        "Same key, same bucket",
        "The hash of a key depends only on the key and the number of buckets, so a key can only be in the bucket its hash selects. After resizing, the number of buckets has changed, and every entry has to move.",
      ],
    ],
    mistakes: [
      "Comparing hashes instead of keys; different keys can share a hash",
      "Keeping entries in their old buckets after resizing",
      "Changing a key object after it was stored",
    ],
    edgeCases: [
      "Anagrams always collide with this simple hash function, which is meant for learning and not for real use or security",
      "Deleting a key that is not stored",
      "Every key in the same bucket",
    ],
    applications: [
      "Dictionaries and sets in most programming languages",
      "Caches",
      "Counting occurrences",
      "Finding duplicates",
    ],
    operations: [
      ["Insert", "O(1)", "O(n)"],
      ["Search", "O(1)", "O(n)"],
      ["Delete", "O(1)", "O(n)"],
      ["Resize", "O(n)", "O(n)"],
    ],
  },
  "union-find": {
    problem:
      "Maintain disjoint sets while they are merged, and answer whether two elements are in the same set.",
    intuition:
      "Each set is a tree whose root is its representative. Merging hangs one root under another. Two elements belong together if they lead to the same root.",
    input:
      "Whole numbers as elements. This view shows up to 12. You can switch between union by rank, by size and neither, and turn path compression on or off.",
    strategy:
      "Find follows parent links to the root. Union links the two roots and puts the smaller or shallower tree below the other. Path compression points every node visited by Find directly at the root.",
    example: [
      "Make sets for 0, 1, 2 and 3.",
      "Union(0, 1) and Union(2, 3) create two trees of rank 1.",
      "Union(1, 3) joins their roots 0 and 2, and the rank grows to 2.",
      "Find(3) passes 2 and reaches 0. With compression, 3 points directly at 0 afterwards.",
    ],
    time: "With both optimizations, m operations on n elements take O(m · α(n)), where the inverse Ackermann function α(n) is below 5 for every input that fits in a computer. A single Find can still take O(log n). Without any optimization, trees can become chains and a Find takes O(n).",
    space: "One parent and one rank or size per element.",
    correctness: [
      [
        "Invariant",
        "Two elements have the same root exactly when a sequence of unions connects them. Compression changes parents but never roots.",
      ],
      [
        "Rank",
        "A tree whose root has rank r contains at least 2^r elements, because the rank grows only when two trees of equal rank are joined. So the height is at most log₂ n.",
      ],
    ],
    mistakes: [
      "Linking the elements themselves in place of their roots",
      "Comparing parents instead of representatives",
      "Expecting to split sets again, which this structure cannot do",
    ],
    edgeCases: [
      "Uniting an element with itself, or two elements of one set, changes nothing",
      "After compression, the rank can be larger than the real height",
    ],
    applications: [
      "Kruskal's algorithm",
      "Connected components while edges are being added",
      "Percolation and image labeling",
    ],
    operations: [
      ["Make set", "O(1)", "O(1)"],
      ["Find", "O(α(n)) amortized", "O(log n)"],
      ["Union", "O(α(n)) amortized", "O(log n)"],
    ],
  },
} as const satisfies Record<string, AlgorithmContent>;
