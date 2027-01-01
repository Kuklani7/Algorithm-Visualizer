import java.util.*;

class ChainedHashTable {
    private static final double MAX_LOAD = 0.75;

    private static class Entry {
        final String key;
        int value;

        Entry(String key, int value) {
            this.key = key;
            this.value = value;
        }
    }

    private List<List<Entry>> buckets;
    private int size = 0;

    ChainedHashTable(int capacity) {
        buckets = emptyBuckets(capacity);
    }

    void put(String key, int value) {
        for (Entry entry : bucket(key)) {
            if (entry.key.equals(key)) {
                entry.value = value;
                return;
            }
        }
        bucket(key).add(new Entry(key, value));
        size++;
        if ((double) size / buckets.size() > MAX_LOAD) resize();
    }

    /** The stored value, or null. */
    Integer get(String key) {
        for (Entry entry : bucket(key)) {
            if (entry.key.equals(key)) return entry.value;
        }
        return null;
    }

    boolean delete(String key) {
        boolean removed = bucket(key).removeIf(entry -> entry.key.equals(key));
        if (removed) size--;
        return removed;
    }

    int size() {
        return size;
    }

    private List<Entry> bucket(String key) {
        // Easy to follow by hand, but too weak for real use: anagrams collide.
        return buckets.get(key.chars().sum() % buckets.size());
    }

    private void resize() {
        List<List<Entry>> old = buckets;
        buckets = emptyBuckets(2 * old.size());
        for (List<Entry> bucket : old) {
            for (Entry entry : bucket) bucket(entry.key).add(entry);
        }
    }

    private static List<List<Entry>> emptyBuckets(int count) {
        List<List<Entry>> buckets = new ArrayList<>();
        for (int i = 0; i < count; i++) buckets.add(new ArrayList<>());
        return buckets;
    }
}
