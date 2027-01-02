#include <algorithm>
#include <vector>

struct Interval {
    int start, end, weight;
};

/** The largest total weight of intervals that do not overlap. */
int weighted_interval_scheduling(std::vector<Interval> intervals) {
    std::sort(intervals.begin(), intervals.end(),
              [](const Interval& a, const Interval& b) { return a.end < b.end; });
    std::vector<int> best{0};
    for (size_t i = 0; i < intervals.size(); i++) {
        // The number of intervals that end by the start of this one.
        auto next = std::upper_bound(
            intervals.begin(), intervals.begin() + i, intervals[i].start,
            [](int start, const Interval& other) { return start < other.end; });
        int compatible = next - intervals.begin();
        best.push_back(std::max(best[i], best[compatible] + intervals[i].weight));
    }
    return best.back();
}
