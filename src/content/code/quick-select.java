import java.util.concurrent.ThreadLocalRandom;

class QuickSelect {
    /** The k-th smallest value, counting from 1. Reorders the array. */
    static int select(int[] a, int k) {
        int lo = 0;
        int hi = a.length - 1;
        while (true) {
            int p = partition(a, lo, hi);
            if (p == k - 1) return a[p];
            if (k - 1 < p) hi = p - 1;
            else lo = p + 1;
        }
    }

    private static int partition(int[] a, int lo, int hi) {
        swap(a, ThreadLocalRandom.current().nextInt(lo, hi + 1), hi);
        int i = lo;
        for (int j = lo; j < hi; j++) {
            if (a[j] < a[hi]) swap(a, i++, j);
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
