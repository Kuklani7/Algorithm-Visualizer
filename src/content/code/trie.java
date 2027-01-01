import java.util.*;

class Trie {
    private static class Node {
        final Map<Character, Node> children = new TreeMap<>();
        boolean isWord;
    }

    private final Node root = new Node();

    void insert(String word) {
        Node node = root;
        for (char letter : word.toCharArray()) {
            node = node.children.computeIfAbsent(letter, key -> new Node());
        }
        node.isWord = true;
    }

    boolean contains(String word) {
        Node node = find(word);
        return node != null && node.isWord;
    }

    List<String> withPrefix(String prefix) {
        List<String> words = new ArrayList<>();
        Node start = find(prefix);
        if (start != null) collect(start, prefix, words);
        return words;
    }

    void delete(String word) {
        delete(root, word, 0);
    }

    /** Returns whether the node is no longer needed. */
    private static boolean delete(Node node, String word, int depth) {
        if (depth == word.length()) {
            node.isWord = false;
        } else {
            Node child = node.children.get(word.charAt(depth));
            if (child != null && delete(child, word, depth + 1)) {
                node.children.remove(word.charAt(depth));
            }
        }
        return node.children.isEmpty() && !node.isWord;
    }

    private Node find(String prefix) {
        Node node = root;
        for (char letter : prefix.toCharArray()) {
            node = node.children.get(letter);
            if (node == null) return null;
        }
        return node;
    }

    private static void collect(Node node, String word, List<String> words) {
        if (node.isWord) words.add(word);
        node.children.forEach((letter, child) -> collect(child, word + letter, words));
    }
}
