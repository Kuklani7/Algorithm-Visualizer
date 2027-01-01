class BubbleSort {
    static void sort(int[] a) {
        int end = a.length - 1;
        while (end > 0) {
            int lastSwap = 0;
            for (int j = 0; j < end; j++) {
                if (a[j] > a[j + 1]) {
                    int value = a[j];
                    a[j] = a[j + 1];
                    a[j + 1] = value;
                    lastSwap = j;
                }
            }
            end = lastSwap; // Everything after the last swap is already in place.
        }
    }
}
