import java.util.*;

class Sudoku {
    /** Fills the zeros of a 9 x 9 board in place. Returns false if there is no solution. */
    static boolean solve(int[][] board) {
        int row = -1;
        int column = -1;
        List<Integer> digits = null;
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                if (board[r][c] != 0) continue;
                List<Integer> options = candidates(board, r, c);
                if (digits == null || options.size() < digits.size()) {
                    row = r;
                    column = c;
                    digits = options;
                }
            }
        }
        if (digits == null) return true; // No square is empty.
        for (int digit : digits) {
            board[row][column] = digit;
            if (solve(board)) return true;
        }
        board[row][column] = 0;
        return false;
    }

    private static List<Integer> candidates(int[][] board, int row, int column) {
        boolean[] used = new boolean[10];
        for (int i = 0; i < 9; i++) {
            used[board[row][i]] = true;
            used[board[i][column]] = true;
            used[board[row - row % 3 + i / 3][column - column % 3 + i % 3]] = true;
        }
        List<Integer> digits = new ArrayList<>();
        for (int digit = 1; digit <= 9; digit++) if (!used[digit]) digits.add(digit);
        return digits;
    }
}
