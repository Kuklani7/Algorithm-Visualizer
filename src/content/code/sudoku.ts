/** Fills the zeros of a 9 x 9 board in place. Returns false if there is no solution. */
export function solveSudoku(board: number[][]): boolean {
  let best: { row: number; column: number; digits: number[] } | undefined;
  for (let row = 0; row < 9; row++) {
    for (let column = 0; column < 9; column++) {
      if (board[row][column] !== 0) continue;
      const digits = candidates(board, row, column);
      if (!best || digits.length < best.digits.length) best = { row, column, digits };
    }
  }
  if (!best) return true; // No square is empty.
  const { row, column, digits } = best;
  for (const digit of digits) {
    board[row][column] = digit;
    if (solveSudoku(board)) return true;
  }
  board[row][column] = 0;
  return false;
}

function candidates(board: number[][], row: number, column: number): number[] {
  const used = new Set<number>();
  const [top, left] = [row - (row % 3), column - (column % 3)];
  for (let i = 0; i < 9; i++) {
    used.add(board[row][i]).add(board[i][column]);
    used.add(board[top + Math.floor(i / 3)][left + (i % 3)]);
  }
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => !used.has(digit));
}
