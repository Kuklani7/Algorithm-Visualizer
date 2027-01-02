#include <algorithm>
#include <vector>

struct Job {
    int duration, deadline;
};

/** The smallest possible maximum lateness, reached by sorting by deadline. */
int minimize_lateness(std::vector<Job> jobs) {
    std::sort(jobs.begin(), jobs.end(),
              [](const Job& a, const Job& b) { return a.deadline < b.deadline; });
    int time = 0, latest = 0;
    for (const Job& job : jobs) {
        time += job.duration;
        latest = std::max(latest, time - job.deadline);
    }
    return latest;
}
