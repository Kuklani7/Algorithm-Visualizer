import java.util.*;

class IntervalPartitioning {
    record Interval(int start, int end) {}

    /** Fewest rooms so that no two intervals overlap in the same room. */
    static int rooms(List<Interval> intervals) {
        List<Interval> sorted = new ArrayList<>(intervals);
        sorted.sort(Comparator.comparingInt(Interval::start));
        // One entry per room: the time at which it becomes free.
        PriorityQueue<Integer> freeAt = new PriorityQueue<>();
        for (Interval interval : sorted) {
            if (!freeAt.isEmpty() && freeAt.element() <= interval.start()) freeAt.remove();
            freeAt.add(interval.end());
        }
        return freeAt.size();
    }
}
