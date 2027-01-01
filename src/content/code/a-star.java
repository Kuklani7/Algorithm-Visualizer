import java.util.*;

class AStar {
    record Cell(int row, int column) {}
    record Entry(int priority, Cell cell) {}

    private static final int[][] MOVES = {{-1, 0}, {0, 1}, {1, 0}, {0, -1}};

    /** A shortest path through the grid, or an empty list. */
    static List<Cell> path(boolean[][] walls, Cell start, Cell goal) {
        Map<Cell, Integer> cost = new HashMap<>(Map.of(start, 0));
        Map<Cell, Cell> previous = new HashMap<>();
        Set<Cell> closed = new HashSet<>();
        PriorityQueue<Entry> open = new PriorityQueue<>(Comparator.comparingInt(Entry::priority));
        open.add(new Entry(estimate(start, goal), start));

        while (!open.isEmpty()) {
            Cell u = open.remove().cell();
            if (u.equals(goal)) {
                LinkedList<Cell> path = new LinkedList<>();
                for (Cell at = goal; at != null; at = previous.get(at)) path.addFirst(at);
                return path;
            }
            if (!closed.add(u)) continue;
            for (int[] move : MOVES) {
                Cell v = new Cell(u.row() + move[0], u.column() + move[1]);
                if (!isFree(walls, v)) continue;
                int candidate = cost.get(u) + 1;
                if (candidate < cost.getOrDefault(v, Integer.MAX_VALUE)) {
                    cost.put(v, candidate);
                    previous.put(v, u);
                    open.add(new Entry(candidate + estimate(v, goal), v));
                }
            }
        }
        return List.of();
    }

    /** Manhattan distance never overestimates when moving in four directions. */
    private static int estimate(Cell a, Cell b) {
        return Math.abs(a.row() - b.row()) + Math.abs(a.column() - b.column());
    }

    private static boolean isFree(boolean[][] walls, Cell cell) {
        return cell.row() >= 0 && cell.row() < walls.length
            && cell.column() >= 0 && cell.column() < walls[0].length
            && !walls[cell.row()][cell.column()];
    }
}
