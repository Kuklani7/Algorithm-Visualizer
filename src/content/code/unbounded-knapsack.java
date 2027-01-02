import java.util.*;

class UnboundedKnapsack {
    record Solution(int value, List<Integer> items) {}

    /** The best value and the indices of the items used. Items may repeat. */
    static Solution solve(int[] weights, int[] values, int capacity) {
        int[] best = new int[capacity + 1];
        int[] choice = new int[capacity + 1];
        Arrays.fill(choice, -1);
        for (int w = 1; w <= capacity; w++) {
            for (int i = 0; i < weights.length; i++) {
                if (weights[i] <= w && values[i] + best[w - weights[i]] > best[w]) {
                    best[w] = values[i] + best[w - weights[i]];
                    choice[w] = i;
                }
            }
        }
        List<Integer> used = new ArrayList<>();
        for (int w = capacity; choice[w] != -1; w -= weights[choice[w]]) used.add(choice[w]);
        return new Solution(best[capacity], used);
    }
}
