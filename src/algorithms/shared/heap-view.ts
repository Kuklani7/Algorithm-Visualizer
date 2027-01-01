import type { Tone, TreeView } from "@/types/view";

/** The tree that the first `size` array elements represent. */
export function heapTree(
  values: readonly number[],
  size: number,
  tone: (i: number) => Tone,
  slot?: "stage",
): TreeView {
  const child = (i: number) => (i < size ? String(i) : null);
  return {
    kind: "tree",
    title: "Heap",
    ...(slot && { slot }),
    roots: size > 0 ? ["0"] : [],
    nodes: values.slice(0, size).map((value, i) => ({
      id: String(i),
      label: String(value),
      note: `[${i}]`,
      tone: tone(i),
      children: 2 * i + 1 < size ? [child(2 * i + 1), child(2 * i + 2)] : [],
    })),
  };
}
