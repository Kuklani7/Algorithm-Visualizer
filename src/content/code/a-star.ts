type Cell = [row: number, column: number];

/** Shortest path on a grid with four directions, or null. walls[r][c] marks blocked cells. */
export function aStar(walls: boolean[][], start: Cell, goal: Cell): Cell[] | null {
  const width = walls[0].length;
  const id = ([r, c]: Cell) => r * width + c;
  const estimate = ([r, c]: Cell) => Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  const cost = new Map([[id(start), 0]]);
  const previous = new Map<number, Cell>();
  const open = [start];
  while (open.length > 0) {
    // A heap would be faster. Scanning keeps the example short.
    let best = 0;
    const total = (cell: Cell) => cost.get(id(cell))! + estimate(cell);
    open.forEach((cell, i) => {
      if (total(cell) < total(open[best])) best = i;
    });
    const [cell] = open.splice(best, 1);
    if (id(cell) === id(goal)) {
      const path = [cell];
      for (let at = previous.get(id(cell)); at; at = previous.get(id(at))) path.unshift(at);
      return path;
    }
    const [r, c] = cell;
    const neighbors: Cell[] = [
      [r - 1, c],
      [r, c + 1],
      [r + 1, c],
      [r, c - 1],
    ];
    for (const next of neighbors) {
      if (walls[next[0]]?.[next[1]] !== false) continue; // Wall or outside the grid.
      const candidate = cost.get(id(cell))! + 1;
      if (candidate >= (cost.get(id(next)) ?? Infinity)) continue;
      cost.set(id(next), candidate);
      previous.set(id(next), cell);
      if (!open.some((other) => id(other) === id(next))) open.push(next);
    }
  }
  return null;
}
