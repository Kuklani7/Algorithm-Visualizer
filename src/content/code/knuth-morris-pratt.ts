/** Entry i: the longest proper prefix of the first i + 1 characters that is also their suffix. */
export function borders(pattern: string): number[] {
  const border = [0];
  let length = 0;
  for (let i = 1; i < pattern.length; i++) {
    while (length > 0 && pattern[i] !== pattern[length]) length = border[length - 1];
    if (pattern[i] === pattern[length]) length++;
    border.push(length);
  }
  return border;
}

/** The start of every occurrence of a nonempty pattern in text. */
export function kmpSearch(text: string, pattern: string): number[] {
  const border = borders(pattern);
  const matches: number[] = [];
  let matched = 0;
  for (let i = 0; i < text.length; i++) {
    while (matched > 0 && text[i] !== pattern[matched]) matched = border[matched - 1];
    if (text[i] === pattern[matched]) matched++;
    if (matched === pattern.length) {
      matches.push(i - matched + 1);
      matched = border[matched - 1]; // Continue, so that overlaps are found.
    }
  }
  return matches;
}
