import { parseIntervals } from "@/algorithms/shared/intervals";
import {
  coinChange,
  editDistance,
  knapsack,
  longestCommonSubsequence,
  longestIncreasingSubsequence,
} from "@/algorithms/dynamic-programming";
import { huffmanCoding, intervalScheduling, offlineCaching } from "@/algorithms/greedy";
import { silentRecorder } from "@/engine/recorder";
import { formatList } from "@/utils/format";
import { createRandom, randomInt } from "@/utils/random";
import { readList } from "../question";
import { distinctNumbers, sampleIntervals, sampleItems, sampleWord } from "../samples";
import {
  arrayFigure,
  numeric,
  readNumbers,
  right,
  tableFigure,
  wrong,
  type Challenge,
} from "./types";

const isSubsequence = (part: readonly unknown[], whole: readonly unknown[]): boolean => {
  let i = 0;
  for (const x of whole) if (i < part.length && x === part[i]) i++;
  return i === part.length;
};

export const OPTIMIZATION_CHALLENGES: readonly Challenge[] = [
  {
    id: "fewest-coins",
    title: "Exact change",
    category: "Dynamic programming",
    difficulty: "Beginner",
    objective: "Find the smallest number of coins for an amount.",
    related: ["coin-change"],
    create: (seed) => {
      const coins = [1, ...distinctNumbers(seed, 2, 3, 8)].sort((a, b) => a - b);
      const amount = randomInt(createRandom(seed), 11, 20);
      const best = coinChange.run({ coins, amount }, silentRecorder) ?? [];
      return {
        views: [arrayFigure(coins, "Coins")],
        statement: `You can use each coin as often as you like. What is the smallest number of coins that add up to ${amount}?`,
        ...numeric(best.length),
        hints: [
          "Starting with the largest coin is not always best. Consider every coin as the last one.",
          `If the last coin is ${coins.at(-1)}, the amount ${amount - (coins.at(-1) ?? 0)} remains.`,
          "For each coin, find the best way to pay what remains, and add one.",
        ],
        explanation: `${[...best].sort((a, b) => b - a).join(" + ")} = ${amount} uses ${best.length} coins, and no combination uses fewer.`,
      };
    },
  },
  {
    id: "pack-the-bag",
    title: "Pack the bag",
    category: "Dynamic programming",
    difficulty: "Intermediate",
    objective: "Choose items with the largest total value for a capacity.",
    related: ["knapsack", "fractional-knapsack"],
    create: (seed) => {
      const items = sampleItems(seed, 5, 6);
      const capacity = 10;
      const { total, chosen } = knapsack.run({ items, capacity }, silentRecorder);
      return {
        views: [
          tableFigure(
            "Items",
            "Item",
            items.map((_, i) => String(i + 1)),
            [
              ["Weight", items.map((i) => i.weight)],
              ["Value", items.map((i) => i.value)],
            ],
          ),
        ],
        statement: `Choose items with a total weight of at most ${capacity} and the largest possible total value. Every item exists once.`,
        kind: "text",
        format: "Item numbers separated by commas, for example 1, 3",
        check: (answer) => {
          const given = readNumbers(answer);
          if (!given || given.some((n) => n < 1 || n > items.length))
            return wrong(`Enter item numbers from 1 to ${items.length}.`);
          if (new Set(given).size !== given.length) return wrong("Every item can be used once.");
          const picked = given.flatMap((n) => items[n - 1] ?? []);
          const weight = picked.reduce((s, i) => s + i.weight, 0);
          const value = picked.reduce((s, i) => s + i.value, 0);
          if (weight > capacity)
            return wrong(`These items weigh ${weight}, which is more than ${capacity}.`);
          return value === total
            ? right(`Value ${value} with weight ${weight}. This is the largest possible value.`)
            : wrong(`These items fit and are worth ${value}, but a larger value is possible.`);
        },
        hints: [
          "The item with the best ratio of value to weight is not always part of the best selection, because space can be left over.",
          `The largest possible value is ${total}.`,
          "For each item, compare the best result with it and without it.",
        ],
        explanation: `Items ${chosen.map((i) => i + 1).join(", ")} are worth ${total}. Dynamic programming finds this by comparing both choices for every item and every capacity.`,
        solution: chosen.map((i) => i + 1).join(", "),
      };
    },
  },
  {
    id: "common-letters",
    title: "What they have in common",
    category: "Dynamic programming",
    difficulty: "Intermediate",
    objective: "Find a longest common subsequence of two strings.",
    related: ["longest-common-subsequence", "edit-distance"],
    create: (seed) => {
      const [a, b] = [sampleWord(seed, 7), sampleWord(seed + 1000, 7)];
      const best = longestCommonSubsequence.run({ a, b }, silentRecorder);
      return {
        views: [arrayFigure([...a], "A"), arrayFigure([...b], "B")],
        statement:
          "Write down a longest common subsequence of both strings. Its letters appear in both strings in the same order, but not necessarily next to each other.",
        kind: "text",
        format: "Letters, for example ABC",
        check: (answer) => {
          const letters = [...answer.toUpperCase().replace(/[^A-Z]/g, "")];
          if (letters.length === 0) return wrong("Enter at least one letter.");
          for (const [name, text] of [
            ["A", a],
            ["B", b],
          ] as const)
            if (!isSubsequence(letters, [...text]))
              return wrong(`${letters.join("")} is not a subsequence of ${name}.`);
          return letters.length === best.length
            ? right(`Length ${best.length} is the largest possible length.`)
            : wrong(
                `This is a common subsequence of length ${letters.length}, but a longer one exists.`,
              );
        },
        hints: [
          "Letters can be skipped in both strings, but their order cannot change.",
          `The longest one has ${best.length} letters.`,
          "For each pair of positions, either the letters match and both are used, or one of them is skipped.",
        ],
        explanation: `${best} is one of them. Others of the same length are accepted as well.`,
        solution: best,
      };
    },
  },
  {
    id: "rising-numbers",
    title: "Only upward",
    category: "Dynamic programming",
    difficulty: "Intermediate",
    objective: "Find a longest increasing subsequence.",
    related: ["longest-increasing-subsequence"],
    create: (seed) => {
      const values = distinctNumbers(seed, 9, 1, 30);
      const { length, indices } = longestIncreasingSubsequence.run({ values }, silentRecorder);
      const solution = indices.map((i) => values[i] ?? 0);
      return {
        views: [arrayFigure(values)],
        statement:
          "Write down a longest strictly increasing subsequence. You may skip values, but not change their order.",
        kind: "text",
        format: "Numbers separated by commas or spaces",
        check: (answer) => {
          const given = readNumbers(answer);
          if (!given) return wrong("Enter whole numbers, separated by commas or spaces.");
          if (!isSubsequence(given, values))
            return wrong("These values do not appear in the array in this order.");
          if (given.some((x, i) => i > 0 && x <= (given[i - 1] ?? 0)))
            return wrong("The values have to increase.");
          return given.length === length
            ? right(`Length ${length} is the largest possible length.`)
            : wrong(`This works and has length ${given.length}, but a longer one exists.`);
        },
        hints: [
          "For each value, ask how long the best subsequence is that ends exactly there.",
          `The longest one has ${length} values.`,
          "The best one ending at a value extends the best one ending at a smaller value before it.",
        ],
        explanation: `${solution.join(", ")} is one of them.`,
        solution: solution.join(", "),
      };
    },
  },
  {
    id: "typing-errors",
    title: "From one word to another",
    category: "Dynamic programming",
    difficulty: "Advanced",
    objective: "Compute the edit distance of two strings.",
    related: ["edit-distance"],
    create: (seed) => {
      const pairs = [
        ["horse", "ros"],
        ["kitten", "sitting"],
        ["graph", "grasp"],
        ["stack", "track"],
        ["merge", "emerge"],
        ["binary", "brainy"],
        ["sunday", "saturday"],
      ] as const;
      const [a, b] = pairs[seed % pairs.length] ?? pairs[0];
      const { distance, edits } = editDistance.run({ a, b }, silentRecorder);
      const list = edits.filter((e) => e.kind !== "keep").map((e) => e.text);
      return {
        views: [arrayFigure([...a], "From"), arrayFigure([...b], "To")],
        statement: `What is the smallest number of edits that turn “${a}” into “${b}”? An edit inserts, deletes or replaces one letter.`,
        ...numeric(distance),
        hints: [
          "Letters that stay the same cost nothing, as long as their order is kept.",
          `The lengths are ${a.length} and ${b.length}, so at least ${Math.abs(a.length - b.length)} insertions or deletions are needed.`,
          "Find the letters that can stay, and count the edits between them.",
        ],
        explanation: `One way with ${distance} edits: ${list.join(", ")}.`,
      };
    },
  },
  {
    id: "most-activities",
    title: "A full day",
    category: "Greedy",
    difficulty: "Beginner",
    objective: "Select as many compatible intervals as possible.",
    related: ["interval-scheduling", "weighted-interval-scheduling"],
    create: (seed) => {
      const rows = sampleIntervals(seed, 7);
      const all = parseIntervals(rows);
      const best = intervalScheduling.run({ intervals: rows }, silentRecorder);
      const first = [...all].sort((a, b) => a.end - b.end)[0];
      return {
        views: [
          {
            kind: "timeline",
            title: "Activities",
            slot: "stage",
            end: Math.max(...all.map((i) => i.end)),
            rows: all.map((i) => ({
              label: i.label,
              bars: [
                {
                  id: i.label,
                  label: `${i.start}–${i.end}`,
                  start: i.start,
                  end: i.end,
                  tone: "idle",
                },
              ],
            })),
          },
        ],
        statement:
          "Select as many activities as possible so that no two overlap. One may start exactly when another ends.",
        kind: "text",
        format: "Letters separated by commas, for example a, c, d",
        check: (answer) => {
          const names = readList(answer.toLowerCase());
          const picked = names.flatMap((n) => all.find((i) => i.label === n) ?? []);
          if (names.length === 0 || picked.length !== names.length)
            return wrong(`Use the letters from a to ${all.at(-1)?.label}.`);
          if (new Set(names).size !== names.length) return wrong("A letter appears twice.");
          for (const a of picked)
            for (const b of picked)
              if (a !== b && a.start < b.end && b.start < a.end)
                return wrong(`${a.label} and ${b.label} overlap.`);
          return picked.length === best.length
            ? right(`${best.length} is the largest possible number.`)
            : wrong(`These ${picked.length} do not overlap, but more are possible.`);
        },
        hints: [
          "An activity that ends early leaves the most time for the others.",
          `The first one to end is ${first?.label}, at time ${first?.end}.`,
          "Select it, skip everything that overlaps it, and repeat with the next one that ends.",
        ],
        explanation: `Choosing the earliest end gives ${formatList(best.map((i) => all[i]?.label ?? ""))}. Any other selection of the same size is accepted as well.`,
        solution: best.map((i) => all[i]?.label).join(", "),
      };
    },
  },
  {
    id: "huffman-bits",
    title: "Short codes for common letters",
    category: "Greedy",
    difficulty: "Advanced",
    objective: "Compute the length of a Huffman encoding.",
    related: ["huffman-coding"],
    create: (seed) => {
      const random = createRandom(seed);
      const counts = [..."abcd"].map((letter) => ({ letter, count: randomInt(random, 1, 4) }));
      const text = counts.map(({ letter, count }) => letter.repeat(count)).join("");
      const { encoded, codes } = huffmanCoding.run({ text }, silentRecorder);
      const sorted = [...counts].sort((a, b) => a.count - b.count);
      return {
        views: [
          tableFigure(
            "Letters",
            "Letter",
            counts.map((c) => c.letter),
            [["Count", counts.map((c) => c.count)]],
          ),
        ],
        statement:
          "A text contains these letters. How many bits does it have when it is encoded with an optimal Huffman code?",
        ...numeric(encoded.length, {
          [text.length * 2]:
            encoded.length === text.length * 2
              ? ""
              : "That is the size with 2 bits for every letter.",
        }),
        hints: [
          "Huffman's algorithm merges the two rarest trees until one is left. The depth of a letter is the length of its code.",
          `The two rarest counts are ${sorted[0]?.count} and ${sorted[1]?.count}, which merge into ${(sorted[0]?.count ?? 0) + (sorted[1]?.count ?? 0)}.`,
          "The total number of bits is the sum of the counts of all merged trees.",
        ],
        explanation: `One optimal code is ${[...codes].map(([letter, code]) => `${letter} = ${code}`).join(", ")}. The encoded text has ${encoded.length} bits.`,
      };
    },
  },
  {
    id: "cache-misses",
    title: "If you knew the future",
    category: "Greedy",
    difficulty: "Advanced",
    objective: "Find the smallest number of cache misses for known requests.",
    related: ["offline-caching"],
    create: (seed) => {
      const random = createRandom(seed);
      const list = Array.from({ length: 10 }, () => "abcd"[randomInt(random, 0, 3)] ?? "a");
      const { misses, hits } = offlineCaching.run(
        { requests: list.join(" "), capacity: 2 },
        silentRecorder,
      );
      return {
        views: [arrayFigure(list, "Requests")],
        statement:
          "A cache holds 2 items and starts empty. All requests are known in advance. What is the smallest possible number of misses?",
        ...numeric(misses, { [hits]: "That is the number of hits." }),
        hints: [
          "When the cache is full, evict the item whose next use is farthest away.",
          `The requests contain ${new Set(list).size} different items, and the first request of each is always a miss.`,
          "Go through the requests. At every miss with a full cache, look ahead to decide what to evict.",
        ],
        explanation: `Evicting the item that is needed last gives ${misses} misses and ${hits} hits. No other strategy does better, even if it knows the future too.`,
      };
    },
  },
];
