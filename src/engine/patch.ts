/** Minimal structural patches for plain JSON data. */
export type Patch =
  | { readonly set: unknown }
  | {
      readonly at: Readonly<Record<string, Patch>>;
      readonly drop?: readonly string[];
      readonly length?: number;
    };

type Container = Record<string, unknown>;

function isContainer(value: unknown): value is Container {
  return typeof value === "object" && value !== null;
}

/** The change that turns `before` into `after`, or null when they are equal. */
export function diff(before: unknown, after: unknown): Patch | null {
  if (Object.is(before, after)) return null;
  if (
    !isContainer(before) ||
    !isContainer(after) ||
    Array.isArray(before) !== Array.isArray(after)
  ) {
    return { set: structuredClone(after) };
  }

  const at: Record<string, Patch> = {};
  for (const key of Object.keys(after)) {
    const change = Object.hasOwn(before, key)
      ? diff(before[key], after[key])
      : { set: structuredClone(after[key]) };
    if (change) at[key] = change;
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.length !== after.length) return { at, length: after.length };
    return Object.keys(at).length > 0 ? { at } : null;
  }
  const drop = Object.keys(before).filter((key) => !Object.hasOwn(after, key));
  if (drop.length > 0) return { at, drop };
  return Object.keys(at).length > 0 ? { at } : null;
}

/** Returns a new value; unchanged parts are shared with `value`. */
export function applyPatch(value: unknown, patch: Patch): unknown {
  if ("set" in patch) return patch.set;
  const base = isContainer(value) ? value : {};
  if (Array.isArray(base)) {
    const next: unknown[] = base.slice(0, patch.length);
    for (const [key, change] of Object.entries(patch.at)) {
      next[Number(key)] = applyPatch(base[Number(key)], change);
    }
    return next;
  }
  const next: Container = { ...base };
  for (const key of patch.drop ?? []) delete next[key];
  for (const [key, change] of Object.entries(patch.at)) next[key] = applyPatch(base[key], change);
  return next;
}
