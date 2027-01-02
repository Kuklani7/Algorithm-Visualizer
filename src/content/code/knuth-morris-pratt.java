import java.util.*;

class KnuthMorrisPratt {
    /** The start of every occurrence of a nonempty pattern in text. */
    static List<Integer> search(String text, String pattern) {
        int[] border = borders(pattern);
        List<Integer> matches = new ArrayList<>();
        int matched = 0;
        for (int i = 0; i < text.length(); i++) {
            while (matched > 0 && text.charAt(i) != pattern.charAt(matched)) {
                matched = border[matched - 1];
            }
            if (text.charAt(i) == pattern.charAt(matched)) matched++;
            if (matched == pattern.length()) {
                matches.add(i - matched + 1);
                matched = border[matched - 1]; // Continue, so that overlaps are found.
            }
        }
        return matches;
    }

    /** Entry i: the longest proper prefix of the first i + 1 characters that is also their suffix. */
    static int[] borders(String pattern) {
        int[] border = new int[pattern.length()];
        int length = 0;
        for (int i = 1; i < pattern.length(); i++) {
            while (length > 0 && pattern.charAt(i) != pattern.charAt(length)) {
                length = border[length - 1];
            }
            if (pattern.charAt(i) == pattern.charAt(length)) length++;
            border[i] = length;
        }
        return border;
    }
}
