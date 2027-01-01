import java.util.*;

class IntervalScheduling {
    record Interval(int start, int end) {}

    /** The largest set of intervals that do not overlap. */
    static List<Interval> select(List<Interval> intervals) {
        List<Interval> sorted = new ArrayList<>(intervals);
        sorted.sort(Comparator.comparingInt(Interval::end));
        List<Interval> chosen = new ArrayList<>();
        int lastEnd = Integer.MIN_VALUE;
        for (Interval interval : sorted) {
            if (interval.start() >= lastEnd) {
                chosen.add(interval);
                lastEnd = interval.end();
            }
        }
        return chosen;
    }
}
