#include <algorithm>
#include <climits>
#include <vector>

struct Interval {
    int start, end;
};

/** As many intervals as possible that do not overlap. */
std::vector<Interval> interval_scheduling(std::vector<Interval> intervals) {
    std::sort(intervals.begin(), intervals.end(),
              [](const Interval& a, const Interval& b) { return a.end < b.end; });
    std::vector<Interval> chosen;
    int free = INT_MIN;
    for (const Interval& interval : intervals) {
        if (interval.start < free) continue;
        chosen.push_back(interval);
        free = interval.end;
    }
    return chosen;
}
