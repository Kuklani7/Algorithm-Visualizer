export function longestCommonSubsequence(x: string, y: string): string {
  const best = Array.from({ length: x.length + 1 }, () => Array<number>(y.length + 1).fill(0));
  for (let i = 1; i <= x.length; i++)
    for (let j = 1; j <= y.length; j++)
      best[i][j] =
        x[i - 1] === y[j - 1] ? best[i - 1][j - 1] + 1 : Math.max(best[i - 1][j], best[i][j - 1]);
  let common = "";
  for (let i = x.length, j = y.length; i > 0 && j > 0;) {
    if (x[i - 1] === y[j - 1]) {
      common = x[i - 1] + common;
      i--;
      j--;
    } else if (best[i - 1][j] >= best[i][j - 1]) i--;
    else j--;
  }
  return common;
}
