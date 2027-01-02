/** The start of every occurrence of pattern in text. */
export function naiveSearch(text: string, pattern: string): number[] {
  const matches: number[] = [];
  for (let start = 0; start + pattern.length <= text.length; start++) {
    let j = 0;
    while (j < pattern.length && text[start + j] === pattern[j]) j++;
    if (j === pattern.length) matches.push(start);
  }
  return matches;
}
