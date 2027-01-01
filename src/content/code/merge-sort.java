class MergeSort {
    static void sort(int[] a) {
        sort(a, new int[a.length], 0, a.length - 1);
    }

    private static void sort(int[] a, int[] buffer, int lo, int hi) {
        if (lo >= hi) return;
        int mid = lo + (hi - lo) / 2;
        sort(a, buffer, lo, mid);
        sort(a, buffer, mid + 1, hi);
        merge(a, buffer, lo, mid, hi);
    }

    private static void merge(int[] a, int[] buffer, int lo, int mid, int hi) {
        System.arraycopy(a, lo, buffer, lo, hi - lo + 1);
        int i = lo;
        int j = mid + 1;
        for (int k = lo; k <= hi; k++) {
            // On a tie, take from the left half to keep the sort stable.
            if (j > hi || (i <= mid && buffer[i] <= buffer[j])) a[k] = buffer[i++];
            else a[k] = buffer[j++];
        }
    }
}
