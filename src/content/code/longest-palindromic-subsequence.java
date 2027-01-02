class LongestPalindromicSubsequence {
    static String find(String s) {
        int n = s.length();
        int[][] best = new int[n + 1][n + 1]; // best[i][j] covers s[i] to s[j - 1].
        for (int i = n - 1; i >= 0; i--) {
            best[i][i + 1] = 1;
            for (int j = i + 2; j <= n; j++) {
                best[i][j] = s.charAt(i) == s.charAt(j - 1)
                    ? 2 + best[i + 1][j - 1]
                    : Math.max(best[i + 1][j], best[i][j - 1]);
            }
        }

        StringBuilder left = new StringBuilder();
        String middle = "";
        int i = 0;
        int j = n;
        while (i < j) {
            if (j - i == 1) {
                middle = s.substring(i, j);
                break;
            }
            if (s.charAt(i) == s.charAt(j - 1)) {
                left.append(s.charAt(i));
                i++;
                j--;
            } else if (best[i + 1][j] >= best[i][j - 1]) {
                i++;
            } else {
                j--;
            }
        }
        return left + middle + new StringBuilder(left).reverse();
    }
}
