/** Every solution as a list with the column of the queen in each row. */
export function nQueens(n: number): number[][] {
  const solutions: number[][] = [];
  const queens: number[] = [];
  const isSafe = (column: number) =>
    queens.every(
      (c, row) => c !== column && Math.abs(c - column) !== queens.length - row, // Diagonals.
    );
  const place = () => {
    if (queens.length === n) {
      solutions.push([...queens]);
      return;
    }
    for (let column = 0; column < n; column++) {
      if (!isSafe(column)) continue;
      queens.push(column);
      place();
      queens.pop();
    }
  };
  place();
  return solutions;
}
