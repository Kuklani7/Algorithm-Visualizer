class UniquePaths {
    /** Paths from the top left to the bottom right, moving right or down. */
    static long count(boolean[][] walls) {
        int columns = walls[0].length;
        long[] ways = new long[columns];
        ways[0] = 1;
        for (boolean[] row : walls) {
            for (int c = 0; c < columns; c++) {
                if (row[c]) ways[c] = 0;
                else if (c > 0) ways[c] += ways[c - 1];
            }
        }
        return ways[columns - 1];
    }
}
