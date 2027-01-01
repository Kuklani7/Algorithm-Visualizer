class SubsetSum {
    /** Whether some of the nonnegative values add up to target. */
    static boolean isPossible(int[] values, int target) {
        boolean[][] possible = new boolean[values.length + 1][target + 1];
        possible[0][0] = true;
        for (int i = 1; i <= values.length; i++) {
            int value = values[i - 1];
            for (int s = 0; s <= target; s++) {
                possible[i][s] = possible[i - 1][s]
                    || (value <= s && possible[i - 1][s - value]);
            }
        }
        return possible[values.length][target];
    }
}
