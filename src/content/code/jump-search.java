class JumpSearch {
    static int indexOf(int[] a, int target) {
        int n = a.length;
        int size = Math.max(1, (int) Math.sqrt(n));
        int start = 0;
        while (start < n && a[Math.min(start + size, n) - 1] < target) start += size;
        for (int i = start; i < Math.min(start + size, n); i++) {
            if (a[i] == target) return i;
        }
        return -1;
    }
}
