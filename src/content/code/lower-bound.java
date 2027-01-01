class LowerBound {
    /** First index whose value is at least target, or a.length. */
    static int lowerBound(int[] a, int target) {
        int left = 0;
        int right = a.length;
        while (left < right) {
            int mid = left + (right - left) / 2;
            if (a[mid] < target) left = mid + 1;
            else right = mid;
        }
        return left;
    }
}
