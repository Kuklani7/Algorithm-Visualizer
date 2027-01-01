import java.util.*;

class FarthestInFuture {
    /** Number of misses of the optimal eviction policy. */
    static int misses(String requests, int capacity) {
        Set<Character> cache = new HashSet<>();
        int misses = 0;
        for (int i = 0; i < requests.length(); i++) {
            char item = requests.charAt(i);
            if (cache.contains(item)) continue;
            misses++;
            if (cache.size() == capacity) {
                int after = i + 1;
                cache.remove(Collections.max(
                    cache, Comparator.comparingInt(cached -> nextUse(requests, cached, after))));
            }
            cache.add(item);
        }
        return misses;
    }

    private static int nextUse(String requests, char item, int after) {
        int index = requests.indexOf(item, after);
        return index == -1 ? Integer.MAX_VALUE : index;
    }
}
