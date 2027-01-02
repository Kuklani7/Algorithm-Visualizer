#include <algorithm>
#include <set>
#include <string>

/** Number of cache misses when the page that is needed farthest in the future is evicted. */
int farthest_in_future(const std::string& requests, size_t capacity) {
    std::set<char> cache;
    int misses = 0;
    for (size_t i = 0; i < requests.size(); i++) {
        if (cache.count(requests[i])) continue;
        misses++;
        if (cache.size() == capacity) {
            // find returns npos, the largest number, if the page is never needed again.
            cache.erase(*std::max_element(cache.begin(), cache.end(), [&](char a, char b) {
                return requests.find(a, i + 1) < requests.find(b, i + 1);
            }));
        }
        cache.insert(requests[i]);
    }
    return misses;
}
