import java.util.*;

class WeightedIntervalScheduling {
    record Interval(int start, int end, int weight) {}

    /** Largest total weight of intervals that do not overlap. */
    static int maximumWeight(List<Interval> intervals) {
        List<Interval> sorted = new ArrayList<>(intervals);
        sorted.sort(Comparator.comparingInt(Interval::end));
        int[] best = new int[sorted.size() + 1];
        for (int j = 1; j <= sorted.size(); j++) {
            Interval interval = sorted.get(j - 1);
            int take = interval.weight() + best[countEndingBy(sorted, interval.start())];
            best[j] = Math.max(best[j - 1], take);
        }
        return best[sorted.size()];
    }

    /** Binary search for the number of intervals that end by the given time. */
    private static int countEndingBy(List<Interval> sorted, int time) {
        int left = 0;
        int right = sorted.size();
        while (left < right) {
            int mid = left + (right - left) / 2;
            if (sorted.get(mid).end() <= time) left = mid + 1;
            else right = mid;
        }
        return left;
    }
}
