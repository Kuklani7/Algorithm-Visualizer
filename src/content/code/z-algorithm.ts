/** z[i] is the length of the longest common prefix of s and s.slice(i). z[0] stays 0. */
export function zFunction(s: string): number[] {
  const z = Array<number>(s.length).fill(0);
  let left = 0;
  let right = 0;
  for (let i = 1; i < s.length; i++) {
    if (i < right) z[i] = Math.min(right - i, z[i - left]);
    while (i + z[i] < s.length && s[z[i]] === s[i + z[i]]) z[i]++;
    if (i + z[i] > right) [left, right] = [i, i + z[i]];
  }
  return z;
}

/** The start of every occurrence. Neither string may contain the character 0. */
export function zSearch(text: string, pattern: string): number[] {
  const z = zFunction(`${pattern}\0${text}`).slice(pattern.length + 1);
  return z.flatMap((length, i) => (length === pattern.length ? [i] : []));
}
