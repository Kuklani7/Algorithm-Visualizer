import java.util.*;

class RadixSort {
    /** Sorts nonnegative integers, one decimal digit at a time. */
    static void sort(int[] a) {
        int max = Arrays.stream(a).max().orElse(0);
        for (long place = 1; max / place > 0; place *= 10) {
            List<List<Integer>> buckets = new ArrayList<>();
            for (int digit = 0; digit < 10; digit++) buckets.add(new ArrayList<>());
            for (int value : a) buckets.get((int) (value / place % 10)).add(value);
            int i = 0;
            for (List<Integer> bucket : buckets) {
                for (int value : bucket) a[i++] = value;
            }
        }
    }
}
