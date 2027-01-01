class MinimumPathSum {
    static int minimum(int[][] cost) {
        int rows = cost.length;
        int columns = cost[0].length;
        int[][] best = new int[rows][columns];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < columns; c++) {
                int before;
                if (r == 0 && c == 0) before = 0;
                else if (r == 0) before = best[r][c - 1];
                else if (c == 0) before = best[r - 1][c];
                else before = Math.min(best[r - 1][c], best[r][c - 1]);
                best[r][c] = cost[r][c] + before;
            }
        }
        return best[rows - 1][columns - 1];
    }
}
