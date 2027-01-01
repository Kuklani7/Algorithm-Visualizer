import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { TableCell } from "@/types/view";

export const parseRequests = (text: string) => text.split(/[\s,]+/).filter(Boolean);

export const offlineCaching = defineAlgorithm({
  pseudocode: [
    "FARTHEST-IN-FUTURE(requests, k)",
    "  for each request r, in order",
    "    if r is in the cache: hit",
    "    else miss:",
    "      if the cache is full",
    "        evict the item whose next request",
    "          is farthest away, or never comes",
    "      load r into the cache",
  ],
  legend: [
    ["done", "Hit"],
    ["current", "Loaded on a miss"],
    ["bad", "Evicted"],
  ],
  facts: [
    [
      "Offline",
      "The choice depends on future requests, so a real system cannot make it. It serves as the yardstick for strategies such as LRU.",
    ],
    [
      "Why optimal",
      "An exchange argument: evicting the farthest item instead of any other never causes an extra miss, because every other item is needed sooner.",
    ],
  ],
  fields: {
    requests: {
      type: "text",
      label: "Requests",
      default: "a b c b d a c d a b",
      maxLength: 80,
      help: "Items separated by spaces or commas. Up to 24 requests of 1 to 3 characters.",
    },
    capacity: { type: "int", label: "Cache capacity", default: 3, min: 1, max: 6 },
  },
  check({ requests }) {
    const list = parseRequests(requests);
    if (list.length > 24)
      return { message: `The table shows at most 24 requests. You entered ${list.length}.` };
    const long = list.find((r) => r.length > 3);
    return long
      ? { message: `The item "${long}" is too long. Use names of 1 to 3 characters.` }
      : null;
  },
  run({ requests, capacity }, recorder) {
    const list = parseRequests(requests);
    const slots: (string | null)[] = Array.from({ length: capacity }, () => null);
    const history: TableCell[][] = slots.map(() => list.map(() => ({ value: null })));
    const outcomes: TableCell[] = list.map(() => ({ value: null }));
    const counters = { hits: 0, misses: 0, evictions: 0 };
    const nextUse = (item: string, after: number) => {
      const at = list.indexOf(item, after + 1);
      return at === -1 ? Infinity : at;
    };
    const show = (at: number) => (at === Infinity ? "never" : `request ${at + 1}`);
    const step = (
      details: Omit<StepInput, "views">,
      i?: number,
      marks: Readonly<Record<number, "done" | "current" | "bad">> = {},
    ) =>
      recorder.step(() => ({
        ...details,
        counters: { ...counters },
        views: [
          {
            kind: "table",
            title: "Cache after each request",
            slot: "stage",
            corner: "Request",
            columns: list.map((r, n) => `${n + 1}: ${r}`),
            rows: [
              ...history.map((cells, s) => ({
                label: `Slot ${s + 1}`,
                cells: cells.map((cell) => ({ ...cell })),
              })),
              { label: "Result", cells: outcomes.map((cell) => ({ ...cell })) },
            ],
          },
          {
            kind: "table",
            title: "Next use of cached items",
            corner: "Slot",
            columns: slots.map((_, s) => String(s + 1)),
            rows: [
              {
                label: "Item",
                cells: slots.map((item, s) => ({
                  value: item,
                  ...(marks[s] && { tone: marks[s] }),
                })),
              },
              {
                label: "Next use",
                cells: slots.map((item) => ({
                  value: item === null ? null : show(nextUse(item, i ?? -1)),
                })),
              },
            ],
          },
        ],
      }));
    step({
      op: "Initialize",
      lines: [1],
      text: `The cache holds ${capacity} ${capacity === 1 ? "item" : "items"} and starts empty.`,
    });
    list.forEach((item, i) => {
      const at = slots.indexOf(item);
      const vars = { request: i + 1, item };
      const save = (changed: number, tone: "done" | "current") => {
        slots.forEach((value, s) => {
          const row = history[s];
          if (row) row[i] = s === changed ? { value, tone } : { value };
        });
        outcomes[i] = tone === "done" ? { value: "hit", tone } : { value: "miss" };
      };
      if (at !== -1) {
        counters.hits++;
        save(at, "done");
        step({ op: "Hit", lines: [2, 3], text: `${item} is already in the cache.`, vars }, i, {
          [at]: "done",
        });
        return;
      }
      counters.misses++;
      let slot = slots.indexOf(null);
      if (slot === -1) {
        slot = slots.reduce(
          (best, _, s) => (nextUse(slots[s] ?? "", i) > nextUse(slots[best] ?? "", i) ? s : best),
          0,
        );
        const victim = slots[slot] ?? "";
        counters.evictions++;
        step(
          {
            op: "Evict",
            lines: [4, 5, 6, 7],
            text: `${item} is missing and the cache is full. ${victim} is evicted because its next use, ${show(nextUse(victim, i))}, is the farthest away.`,
            vars,
          },
          i,
          { [slot]: "bad" },
        );
      }
      slots[slot] = item;
      save(slot, "current");
      step(
        { op: "Miss", lines: [4, 8], text: `${item} is loaded into slot ${slot + 1}.`, vars },
        i,
        { [slot]: "current" },
      );
    });
    step(
      {
        op: "Finished",
        lines: [2],
        text: "No replacement strategy can have fewer misses on this sequence.",
        result: `${counters.hits} hits, ${counters.misses} misses`,
      },
      list.length - 1,
    );
    return { ...counters };
  },
});
