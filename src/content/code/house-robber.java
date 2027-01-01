class HouseRobber {
    /** Largest sum without taking two neighboring values. */
    static int best(int[] values) {
        int beforeLast = 0;
        int last = 0;
        for (int value : values) {
            int next = Math.max(last, beforeLast + value);
            beforeLast = last;
            last = next;
        }
        return last;
    }
}
