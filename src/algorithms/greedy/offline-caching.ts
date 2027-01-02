import { defineAlgorithm } from "@/engine/execute";
import type { StepInput } from "@/types/step";
import type { AlgorithmModule } from "@/types/algorithm";
import type { TableCell } from "@/types/view";

export const parseRequests = (text: string) => text.split(/[\s,]+/).filter(Boolean);

/** What a policy may look at when it has to evict an item. */
export interface CacheState {
  readonly list: readonly string[];
  /** Position of the current request. */
  readonly now: number;
  readonly slots: readonly string[];
  /** When each slot was loaded and last used. */
  readonly loaded: readonly number[];
  readonly used: readonly number[];
}

export interface CachePolicy extends Pick<AlgorithmModule, "pseudocode" | "facts"> {
  /** Returns the slot to evict and why, as the end of "x is evicted because …". */
  readonly evict: (state: CacheState) => { slot: number; reason: string };
  readonly conclusion: string;
}

export function nextUse(list: readonly string[], item: string, after: number): number {
  const at = list.indexOf(item, after + 1);
  return at === -1 ? Infinity : at;
}
const show = (at: number) => (at === Infinity ? "never" : `request ${at + 1}`);

/** One simulation for every replacement policy, so that only the choice of victim differs. */
export const createCaching = (policy: CachePolicy) =>
  defineAlgorithm({
    pseudocode: policy.pseudocode,
    legend: [
      ["done", "Hit"],
      ["current", "Loaded on a miss"],
      ["bad", "Evicted"],
    ],
    ...(policy.facts && { facts: policy.facts }),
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
      const loaded = slots.map(() => -1);
      const used = slots.map(() => -1);
      /** Steps reported so far, which locates each eviction in the trace. */
      let steps = 0;
      const evictions: { step: number; now: number; before: string[]; victim: string }[] = [];
      const step = (
        details: Omit<StepInput, "views">,
        i?: number,
        marks: Readonly<Record<number, "done" | "current" | "bad">> = {},
      ) => {
        steps++;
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
                    value: item === null ? null : show(nextUse(list, item, i ?? -1)),
                  })),
                },
              ],
            },
          ],
        }));
      };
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
          used[at] = i;
          save(at, "done");
          step({ op: "Hit", lines: [2, 3], text: `${item} is already in the cache.`, vars }, i, {
            [at]: "done",
          });
          return;
        }
        counters.misses++;
        let slot = slots.indexOf(null);
        if (slot === -1) {
          const before = slots.map((item) => item ?? "");
          const choice = policy.evict({ list, now: i, slots: before, loaded, used });
          slot = choice.slot;
          const victim = before[slot] ?? "";
          evictions.push({ step: steps, now: i, before, victim });
          counters.evictions++;
          step(
            {
              op: "Evict",
              lines: [4, 5, 6, 7],
              text: `${item} is missing and the cache is full. ${victim} is evicted because ${choice.reason}.`,
              vars,
            },
            i,
            { [slot]: "bad" },
          );
        }
        slots[slot] = item;
        loaded[slot] = i;
        used[slot] = i;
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
          text: policy.conclusion,
          result: `${counters.hits} hits, ${counters.misses} misses`,
        },
        list.length - 1,
      );
      return { ...counters, evicted: evictions };
    },
  });

export const offlineCaching = createCaching({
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
  evict: ({ list, now, slots }) => {
    const slot = slots.reduce(
      (best, item, s) =>
        nextUse(list, item, now) > nextUse(list, slots[best] ?? "", now) ? s : best,
      0,
    );
    const next = nextUse(list, slots[slot] ?? "", now);
    return { slot, reason: `its next use, ${show(next)}, is the farthest away` };
  },
  conclusion: "No replacement strategy can have fewer misses on this sequence.",
});
