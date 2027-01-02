#include <array>
#include <bitset>

using Board = std::array<std::array<int, 9>, 9>;

/** Bit d is set if digit d already appears in the row, column or box. */
std::bitset<10> used_digits(const Board& board, int row, int column) {
    std::bitset<10> used;
    for (int i = 0; i < 9; i++) {
        used.set(board[row][i]);
        used.set(board[i][column]);
        used.set(board[row - row % 3 + i / 3][column - column % 3 + i % 3]);
    }
    return used;
}

/** Fills the zeros of the board in place. Returns false if there is no solution. */
bool solve_sudoku(Board& board) {
    int row = -1, column = -1, most = -1;
    for (int r = 0; r < 9; r++) {
        for (int c = 0; c < 9; c++) {
            if (board[r][c] != 0) continue;
            int count = used_digits(board, r, c).count();
            if (count > most) {  // The most used digits leave the fewest candidates.
                row = r;
                column = c;
                most = count;
            }
        }
    }
    if (row == -1) return true;  // No square is empty.
    std::bitset<10> used = used_digits(board, row, column);
    for (int digit = 1; digit <= 9; digit++) {
        if (used[digit]) continue;
        board[row][column] = digit;
        if (solve_sudoku(board)) return true;
    }
    board[row][column] = 0;
    return false;
}
