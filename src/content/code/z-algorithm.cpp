#include <algorithm>
#include <string>
#include <vector>

/** z[i] is the length of the longest common prefix of s and s.substr(i). z[0] stays 0. */
std::vector<size_t> z_function(const std::string& s) {
    std::vector<size_t> z(s.size());
    size_t left = 0, right = 0;
    for (size_t i = 1; i < s.size(); i++) {
        if (i < right) z[i] = std::min(right - i, z[i - left]);
        while (i + z[i] < s.size() && s[z[i]] == s[i + z[i]]) z[i]++;
        if (i + z[i] > right) {
            left = i;
            right = i + z[i];
        }
    }
    return z;
}

/** The start of every occurrence. Neither string may contain the character 0. */
std::vector<int> z_search(const std::string& text, const std::string& pattern) {
    std::vector<size_t> z = z_function(pattern + '\0' + text);
    std::vector<int> matches;
    for (size_t i = 0; i < text.size(); i++) {
        if (z[pattern.size() + 1 + i] == pattern.size()) matches.push_back(i);
    }
    return matches;
}
