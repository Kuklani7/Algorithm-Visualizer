import java.util.*;

class MinimizeLateness {
    record Job(int duration, int deadline) {}

    /** Smallest possible maximum lateness for a nonempty list of jobs. Negative means early. */
    static int maximumLateness(List<Job> jobs) {
        List<Job> sorted = new ArrayList<>(jobs);
        sorted.sort(Comparator.comparingInt(Job::deadline));
        int time = 0;
        int maximum = Integer.MIN_VALUE;
        for (Job job : sorted) {
            time += job.duration();
            maximum = Math.max(maximum, time - job.deadline());
        }
        return maximum;
    }
}
