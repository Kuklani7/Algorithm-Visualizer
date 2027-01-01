import java.util.*;

class Knapsack {
    record Solution(int value, List<Integer> items) {}

    static Solution solve(int[] weights, int[] values, int capacity) {
        int n = weights.length;
        int[][] best = new int[n + 1][capacity + 1];
        for (int i = 1; i <= n; i++) {
            for (int w = 0; w <= capacity; w++) {
                best[i][w] = best[i - 1][w];
                if (weights[i - 1] <= w) {
                    int take = values[i - 1] + best[i - 1][w - weights[i - 1]];
                    best[i][w] = Math.max(best[i][w], take);
                }
            }
        }

        LinkedList<Integer> chosen = new LinkedList<>();
        for (int i = n, w = capacity; i > 0; i--) {
            if (best[i][w] != best[i - 1][w]) {
                chosen.addFirst(i - 1);
                w -= weights[i - 1];
            }
        }
        return new Solution(best[n][capacity], chosen);
    }
}
