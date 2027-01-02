import java.util.*;

class NaiveStringMatching {
    /** The start of every occurrence of pattern in text. */
    static List<Integer> search(String text, String pattern) {
        List<Integer> matches = new ArrayList<>();
        for (int start = 0; start + pattern.length() <= text.length(); start++) {
            int j = 0;
            while (j < pattern.length() && text.charAt(start + j) == pattern.charAt(j)) j++;
            if (j == pattern.length()) matches.add(start);
        }
        return matches;
    }
}
