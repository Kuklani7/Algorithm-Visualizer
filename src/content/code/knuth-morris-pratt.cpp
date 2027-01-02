#include <string>
#include <vector>

/** Entry i: the longest proper prefix of the first i + 1 characters that is also their suffix. */
std::vector<int> borders(const std::string& pattern) {
    std::vector<int> border(pattern.size());
    int length = 0;
    for (size_t i = 1; i < pattern.size(); i++) {
        while (length > 0 && pattern[i] != pattern[length]) length = border[length - 1];
        if (pattern[i] == pattern[length]) length++;
        border[i] = length;
    }
    return border;
}

/** The start of every occurrence of a nonempty pattern in text. */
std::vector<int> kmp_search(const std::string& text, const std::string& pattern) {
    std::vector<int> border = borders(pattern), matches;
    int matched = 0;
    for (size_t i = 0; i < text.size(); i++) {
        while (matched > 0 && text[i] != pattern[matched]) matched = border[matched - 1];
        if (text[i] == pattern[matched]) matched++;
        if (matched == static_cast<int>(pattern.size())) {
            matches.push_back(i - matched + 1);
            matched = border[matched - 1];  // Continue, so that overlaps are found.
        }
    }
    return matches;
}
