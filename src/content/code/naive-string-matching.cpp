#include <string>
#include <vector>

/** The start of every occurrence of pattern in text. */
std::vector<int> naive_search(const std::string& text, const std::string& pattern) {
    std::vector<int> matches;
    for (size_t start = 0; start + pattern.size() <= text.size(); start++) {
        size_t j = 0;
        while (j < pattern.size() && text[start + j] == pattern[j]) j++;
        if (j == pattern.size()) matches.push_back(start);
    }
    return matches;
}
