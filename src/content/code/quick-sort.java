import java.util.concurrent.ThreadLocalRandom;

class QuickSort {
    static void sort(int[] a) {
        sort(a, 0, a.length - 1);
    }

    private static void sort(int[] a, int lo, int hi) {
        if (lo >= hi) return;
        int p = partition(a, lo, hi);
        sort(a, lo, p - 1);
        sort(a, p + 1, hi);
    }

    /** Lomuto partition with a random pivot. Returns the pivot's final index. */
    private static int partition(int[] a, int lo, int hi) {
        swap(a, ThreadLocalRandom.current().nextInt(lo, hi + 1), hi);
        int pivot = a[hi];
        int i = lo;
        for (int j = lo; j < hi; j++) {
            if (a[j] < pivot) swap(a, i++, j);
        }
        swap(a, i, hi);
        return i;
    }

    private static void swap(int[] a, int i, int j) {
        int value = a[i];
        a[i] = a[j];
        a[j] = value;
    }
}
