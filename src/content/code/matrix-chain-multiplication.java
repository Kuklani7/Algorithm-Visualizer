class MatrixChainMultiplication {
    record Plan(long cost, String order) {}

    /** Matrix i has p[i] rows and p[i + 1] columns. */
    static Plan plan(int[] p) {
        int n = p.length - 1;
        long[][] cost = new long[n][n];
        int[][] split = new int[n][n];
        for (int length = 2; length <= n; length++) {
            for (int i = 0; i + length <= n; i++) {
                int j = i + length - 1;
                cost[i][j] = Long.MAX_VALUE;
                for (int k = i; k < j; k++) {
                    long total = cost[i][k] + cost[k + 1][j] + (long) p[i] * p[k + 1] * p[j + 1];
                    if (total < cost[i][j]) {
                        cost[i][j] = total;
                        split[i][j] = k;
                    }
                }
            }
        }
        return new Plan(cost[0][n - 1], order(split, 0, n - 1));
    }

    private static String order(int[][] split, int i, int j) {
        if (i == j) return "A" + (i + 1);
        int k = split[i][j];
        return "(" + order(split, i, k) + " " + order(split, k + 1, j) + ")";
    }
}
