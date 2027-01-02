import java.util.*;

class ZAlgorithm {
    /** z[i] is the length of the longest common prefix of s and s.substring(i). z[0] stays 0. */
    static int[] zFunction(String s) {
        int[] z = new int[s.length()];
        int left = 0;
        int right = 0;
        for (int i = 1; i < s.length(); i++) {
            if (i < right) z[i] = Math.min(right - i, z[i - left]);
            while (i + z[i] < s.length() && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (i + z[i] > right) {
                left = i;
                right = i + z[i];
            }
        }
        return z;
    }

    /** The start of every occurrence. Neither string may contain the character 0. */
    static List<Integer> search(String text, String pattern) {
        int[] z = zFunction(pattern + '\0' + text);
        List<Integer> matches = new ArrayList<>();
        for (int i = 0; i < text.length(); i++) {
            if (z[pattern.length() + 1 + i] == pattern.length()) matches.add(i);
        }
        return matches;
    }
}
