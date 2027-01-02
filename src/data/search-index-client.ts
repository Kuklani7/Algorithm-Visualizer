export interface SearchItem {
  readonly kind: string;
  readonly label: string;
  readonly detail: string;
  readonly href: string;
  /** Further words that find it, such as abbreviations. */
  readonly terms?: string;
}

/** Best matches first. Every word of the query has to occur somewhere. */
export function searchItems<T extends SearchItem>(items: readonly T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const all = words.join(" ");
  const score = (item: T): number => {
    const label = item.label.toLowerCase();
    const terms = ` ${item.terms?.toLowerCase() ?? ""} `;
    const text = `${label} ${terms} ${item.kind.toLowerCase()} ${item.detail.toLowerCase()}`;
    if (!words.every((w) => text.includes(w))) return 0;
    if (label === all) return 6;
    if (terms.includes(` ${all} `)) return 5;
    if (label.startsWith(all)) return 4;
    if (words.every((w) => ` ${label}`.includes(` ${w}`))) return 3;
    if (words.every((w) => label.includes(w))) return 2;
    return 1;
  };
  return items
    .map((item) => ({ item, points: score(item) }))
    .filter((x) => x.points > 0)
    .sort((a, b) => b.points - a.points)
    .map((x) => x.item);
}
