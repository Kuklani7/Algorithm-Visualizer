export function longestPalindromicSubsequence(s: string): string {
  const n = s.length;
  // best[i][j] covers s[i] to s[j - 1].
  const best = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    best[i][i + 1] = 1;
    for (let j = i + 2; j <= n; j++)
      best[i][j] =
        s[i] === s[j - 1] ? 2 + best[i + 1][j - 1] : Math.max(best[i + 1][j], best[i][j - 1]);
  }
  const build = (i: number, j: number): string => {
    if (j - i <= 1) return s.slice(i, j);
    if (s[i] === s[j - 1]) return s[i] + build(i + 1, j - 1) + s[i];
    return best[i + 1][j] >= best[i][j - 1] ? build(i + 1, j) : build(i, j - 1);
  };
  return build(0, n);
}
