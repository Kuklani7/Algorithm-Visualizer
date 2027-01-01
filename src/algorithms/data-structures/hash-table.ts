import {
  defineStructure,
  intArgument,
  wordArgument,
  type OperationContext,
} from "@/algorithms/shared/structure";
import type { StepInput } from "@/types/step";
import type { BucketsView, Tone } from "@/types/view";

const MAX_LOAD = 0.75;
const MAX_BUCKETS = 24;
interface HashState {
  buckets: { key: string; value: number }[][];
}
const codeSum = (key: string) => [...key].reduce((sum, c) => sum + (c.codePointAt(0) ?? 0), 0);
export const bucketOf = (key: string, buckets: number) => codeSum(key) % buckets;
const sizeOf = (s: HashState) => s.buckets.reduce((n, b) => n + b.length, 0);

function bucketsView(
  { buckets }: HashState,
  active?: number,
  key?: string,
  tone: Tone = "current",
): BucketsView {
  return {
    kind: "buckets",
    title: "Buckets",
    slot: "stage",
    buckets: buckets.map((items, i) => ({
      label: String(i),
      tone: i === active ? "compare" : "idle",
      items: items.map((e) => ({
        label: `${e.key}: ${e.value}`,
        tone: e.key === key ? tone : "idle",
      })),
    })),
  };
}
function reporter(s: HashState, context: OperationContext) {
  return (details: Omit<StepInput, "views">, active?: number, key?: string, tone?: Tone) =>
    context.step(() => ({
      ...details,
      vars: {
        size: sizeOf(s),
        buckets: s.buckets.length,
        "load factor": (sizeOf(s) / s.buckets.length).toFixed(2),
        ...details.vars,
      },
      views: [bucketsView(s, active, key, tone)],
    }));
}
function hash(s: HashState, key: string, line: number, step: ReturnType<typeof reporter>): number {
  const at = bucketOf(key, s.buckets.length);
  step(
    {
      op: "Hash key",
      lines: [line],
      text: `The character codes of "${key}" add up to ${codeSum(key)}, which selects bucket ${at}.`,
      formula: `${codeSum(key)} mod ${s.buckets.length} = ${at}`,
      vars: { key },
    },
    at,
  );
  return at;
}
/** Scans one chain and reports each comparison. Returns the entry's position or −1. */
function scan(
  s: HashState,
  at: number,
  key: string,
  line: number,
  step: ReturnType<typeof reporter>,
): number {
  const chain = s.buckets[at] ?? [];
  for (const [i, entry] of chain.entries()) {
    const match = entry.key === key;
    step(
      {
        op: match ? "Match" : "Compare",
        lines: [line],
        text: match
          ? `"${entry.key}" is the key.`
          : `"${entry.key}" shares the bucket but is a different key.`,
        vars: { key },
      },
      at,
      entry.key,
      match ? "done" : "current",
    );
    if (match) return i;
  }
  return -1;
}

export const hashTable = defineStructure({
  pseudocode: [
    "HASH(k): (sum of the character codes of k) mod m",
    "INSERT(T, k, v)",
    "  b ← HASH(k)",
    "  if k is in bucket b: replace its value",
    "  else append (k, v) to bucket b",
    "  if size / m > 0.75: RESIZE(T)",
    "SEARCH(T, k)",
    "  compare k with every key in bucket HASH(k)",
    "DELETE(T, k)",
    "  remove k from bucket HASH(k)",
    "RESIZE(T)",
    "  double m; insert every entry again,",
    "    because its bucket depends on m",
  ],
  legend: [
    ["idle", "Entry"],
    ["compare", "Selected bucket"],
    ["current", "Being compared"],
    ["done", "Match or new entry"],
    ["bad", "Being removed"],
  ],
  facts: [
    [
      "Hash function",
      'The sum of character codes is easy to follow, but weak: anagrams such as "ab" and "ba" always collide. Real tables use better functions.',
    ],
    ["Load factor", "size / buckets. Above 0.75, the table doubles."],
    ["Duplicates", "Each key is stored once. Inserting it again replaces its value."],
  ],
  fields: {
    capacity: {
      type: "int",
      label: "Initial buckets",
      default: 5,
      min: 2,
      max: 12,
      help: "Changing this replays the whole log.",
    },
  },
  example: "insert ann 31; insert bob 25; insert nan 47; insert eve 52",
  create: ({ capacity }): HashState => ({ buckets: Array.from({ length: capacity }, () => []) }),
  views: (s) => [bucketsView(s)],
  operations: [
    {
      id: "insert",
      label: "Insert",
      args: [wordArgument("Key", "dan", 6), intArgument("Value", 19)],
      run(s, context) {
        const step = reporter(s, context);
        const [key, value] = [context.text(0), context.int(1)];
        if (key === "")
          return step({
            op: "Invalid key",
            lines: [2],
            text: "A key needs at least one character.",
            result: "Nothing changed",
          });
        const at = hash(s, key, 3, step);
        const chain = s.buckets[at] ?? [];
        const existing = scan(s, at, key, 4, step);
        const collision = existing === -1 && chain.length > 0;
        const isFull =
          (sizeOf(s) + 1) / (s.buckets.length * 2) > MAX_LOAD ||
          ((sizeOf(s) + 1) / s.buckets.length > MAX_LOAD && s.buckets.length * 2 > MAX_BUCKETS);
        if (existing === -1 && isFull)
          return step({
            op: "Limit",
            lines: [2],
            text: `This view shows at most ${MAX_BUCKETS} buckets, so the table cannot grow for "${key}".`,
            result: "Nothing changed",
          });
        if (existing !== -1) {
          chain[existing] = { key, value };
          return step(
            {
              op: "Replace value",
              lines: [4],
              text: `"${key}" is already stored, so its value becomes ${value}.`,
              vars: { key },
              result: `Updated "${key}"`,
            },
            at,
            key,
            "done",
          );
        }
        chain.push({ key, value });
        const load = sizeOf(s) / s.buckets.length;
        const resize = load > MAX_LOAD;
        step(
          {
            op: collision ? "Chain" : "Store",
            lines: [5, 6],
            text: `${collision ? `Bucket ${at} already holds other keys. This is a collision, and "${key}" joins the chain.` : `Bucket ${at} was empty, so "${key}" is stored there.`}${resize ? ` The load factor ${load.toFixed(2)} is above ${MAX_LOAD}, so the table must grow.` : ""}`,
            vars: { key },
            ...(!resize && { result: `Inserted "${key}"` }),
          },
          at,
          key,
          "done",
        );
        if (!resize) return;
        const entries = s.buckets.flat();
        s.buckets = Array.from({ length: s.buckets.length * 2 }, () => []);
        step({
          op: "Allocate",
          lines: [11, 12],
          text: `A new table with ${s.buckets.length} buckets is created.`,
        });
        for (const entry of entries) {
          const target = bucketOf(entry.key, s.buckets.length);
          s.buckets[target]?.push(entry);
          step(
            {
              op: "Rehash",
              lines: [12, 13],
              text: `"${entry.key}" now belongs in bucket ${target}.`,
              formula: `${codeSum(entry.key)} mod ${s.buckets.length} = ${target}`,
            },
            target,
            entry.key,
            "done",
          );
        }
        step(
          {
            op: "Finished",
            lines: [12],
            text: "Resizing is expensive but rare, so inserting still takes constant time on average.",
            result: `Inserted "${key}" and grew to ${s.buckets.length} buckets`,
          },
          undefined,
          key,
          "done",
        );
      },
    },
    {
      id: "search",
      label: "Search",
      args: [wordArgument("Key", "nan", 6)],
      run(s, context) {
        const step = reporter(s, context);
        const key = context.text(0);
        const at = hash(s, key, 8, step);
        const found = scan(s, at, key, 8, step);
        const value = s.buckets[at]?.[found]?.value;
        step(
          {
            op: value === undefined ? "Not found" : "Found",
            lines: [8],
            text:
              value === undefined
                ? `Bucket ${at} does not contain "${key}", and no other bucket could.`
                : `Only bucket ${at} had to be checked.`,
            vars: { key },
            result:
              value === undefined ? `"${key}" is not stored` : `"${key}" has the value ${value}`,
          },
          at,
          key,
          "done",
        );
      },
    },
    {
      id: "delete",
      label: "Delete",
      args: [wordArgument("Key", "bob", 6)],
      run(s, context) {
        const step = reporter(s, context);
        const key = context.text(0);
        const at = hash(s, key, 10, step);
        const found = scan(s, at, key, 10, step);
        if (found === -1)
          return step(
            {
              op: "Not found",
              lines: [10],
              text: `Bucket ${at} does not contain "${key}".`,
              vars: { key },
              result: "Nothing changed",
            },
            at,
          );
        s.buckets[at]?.splice(found, 1);
        step(
          {
            op: "Remove",
            lines: [10],
            text: "The rest of the chain stays as it was.",
            vars: { key },
            result: `Deleted "${key}"`,
          },
          at,
        );
      },
    },
  ],
});
