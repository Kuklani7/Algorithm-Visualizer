import java.util.Arrays;

class CountingSort {
    static int[] sorted(int[] a) {
        if (a.length == 0) return a;
        int min = Arrays.stream(a).min().getAsInt();
        int max = Arrays.stream(a).max().getAsInt();
        int[] count = new int[max - min + 1];
        for (int value : a) count[value - min]++;
        for (int i = 1; i < count.length; i++) count[i] += count[i - 1];
        int[] output = new int[a.length];
        // Backwards, so that equal values keep their order.
        for (int i = a.length - 1; i >= 0; i--) output[--count[a[i] - min]] = a[i];
        return output;
    }
}
