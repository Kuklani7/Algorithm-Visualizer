import java.util.*;

class LongestIncreasingSubsequence {
    /** One longest strictly increasing subsequence. */
    static List<Integer> find(int[] a) {
        int[] length = new int[a.length];
        int[] previous = new int[a.length];
        int best = -1;
        for (int i = 0; i < a.length; i++) {
            length[i] = 1;
            previous[i] = -1;
            for (int j = 0; j < i; j++) {
                if (a[j] < a[i] && length[j] + 1 > length[i]) {
                    length[i] = length[j] + 1;
                    previous[i] = j;
                }
            }
            if (best == -1 || length[i] > length[best]) best = i;
        }
        LinkedList<Integer> result = new LinkedList<>();
        for (int at = best; at != -1; at = previous[at]) result.addFirst(a[at]);
        return result;
    }
}
