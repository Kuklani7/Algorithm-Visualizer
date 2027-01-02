import java.util.*;

class NQueens {
    /** Every solution as an array with the column of the queen in each row. */
    static List<int[]> solve(int n) {
        List<int[]> solutions = new ArrayList<>();
        place(0, new int[n], solutions);
        return solutions;
    }

    private static void place(int row, int[] queens, List<int[]> solutions) {
        if (row == queens.length) {
            solutions.add(queens.clone());
            return;
        }
        for (int column = 0; column < queens.length; column++) {
            if (isSafe(row, column, queens)) {
                queens[row] = column;
                place(row + 1, queens, solutions);
            }
        }
    }

    private static boolean isSafe(int row, int column, int[] queens) {
        for (int r = 0; r < row; r++) {
            int distance = Math.abs(queens[r] - column);
            if (distance == 0 || distance == row - r) return false;
        }
        return true;
    }
}
