#include <algorithm>
#include <functional>
#include <queue>
#include <vector>

struct Interval {
    int start, end;
};

/** The fewest rooms in which all intervals fit. */
int interval_partitioning(std::vector<Interval> intervals) {
    std::sort(intervals.begin(), intervals.end(),
              [](const Interval& a, const Interval& b) { return a.start < b.start; });
    // When each room becomes free, earliest first.
    std::priority_queue<int, std::vector<int>, std::greater<int>> rooms;
    for (const Interval& interval : intervals) {
        if (!rooms.empty() && rooms.top() <= interval.start) rooms.pop();
        rooms.push(interval.end);
    }
    return rooms.size();
}
