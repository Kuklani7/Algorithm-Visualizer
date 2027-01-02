import java.util.*;

class RodCutting {
    record Solution(int price, List<Integer> pieces) {}

    /** prices[i] is the price of a piece of length i + 1. */
    static Solution cut(int[] prices) {
        int n = prices.length;
        int[] best = new int[n + 1];
        int[] first = new int[n + 1];
        for (int length = 1; length <= n; length++) {
            best[length] = -1;
            for (int piece = 1; piece <= length; piece++) {
                int total = prices[piece - 1] + best[length - piece];
                if (total > best[length]) {
                    best[length] = total;
                    first[length] = piece;
                }
            }
        }
        List<Integer> pieces = new ArrayList<>();
        for (int length = n; length > 0; length -= first[length]) pieces.add(first[length]);
        return new Solution(best[n], pieces);
    }
}
