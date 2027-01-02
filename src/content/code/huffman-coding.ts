type Tree = { count: number; symbol?: string; children?: [Tree, Tree] };

/** A prefix code with the shortest possible total length. */
export function huffmanCodes(text: string): Map<string, string> {
  const counts = new Map<string, number>();
  for (const symbol of text) counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  // Sorting replaces a priority queue, which is fine for small alphabets.
  const trees: Tree[] = [...counts].map(([symbol, count]) => ({ symbol, count }));
  while (trees.length > 1) {
    trees.sort((a, b) => b.count - a.count);
    const [a, b] = [trees.pop()!, trees.pop()!];
    trees.push({ count: a.count + b.count, children: [a, b] });
  }
  const codes = new Map<string, string>();
  const walk = ({ symbol, children }: Tree, code: string) => {
    if (symbol !== undefined) codes.set(symbol, code || "0");
    children?.forEach((child, bit) => walk(child, code + bit));
  };
  if (trees[0]) walk(trees[0], "");
  return codes;
}
