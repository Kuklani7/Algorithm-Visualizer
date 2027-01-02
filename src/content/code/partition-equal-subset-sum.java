import java.util.*;

class PartitionEqualSubsetSum {
    /** Tells whether positive integers can be split into two groups with equal sums. */
    static boolean canPartition(int[] numbers) {
        int total = Arrays.stream(numbers).sum();
        if (total % 2 == 1) return false;
        int half = total / 2;
        boolean[] reachable = new boolean[half + 1];
        reachable[0] = true;
        for (int number : numbers) {
            // Downward, so that no number is used twice.
            for (int s = half; s >= number; s--) reachable[s] |= reachable[s - number];
        }
        return reachable[half];
    }
}
