import java.util.*;

class Huffman {
    private record Node(int count, int order, char symbol, Node left, Node right) {}

    /** A prefix-free code for every character of text. */
    static Map<Character, String> codes(String text) {
        Map<Character, Integer> counts = new TreeMap<>();
        for (char c : text.toCharArray()) counts.merge(c, 1, Integer::sum);

        PriorityQueue<Node> queue = new PriorityQueue<>(
            Comparator.comparingInt(Node::count).thenComparingInt(Node::order));
        int order = 0;
        for (var entry : counts.entrySet()) {
            queue.add(new Node(entry.getValue(), order++, entry.getKey(), null, null));
        }
        while (queue.size() > 1) {
            Node left = queue.remove();
            Node right = queue.remove();
            queue.add(new Node(left.count() + right.count(), order++, '\0', left, right));
        }

        Map<Character, String> codes = new TreeMap<>();
        if (!queue.isEmpty()) assign(queue.remove(), "", codes);
        return codes;
    }

    private static void assign(Node node, String code, Map<Character, String> codes) {
        if (node.left() == null) {
            // A text with a single distinct character still needs one bit per character.
            codes.put(node.symbol(), code.isEmpty() ? "0" : code);
            return;
        }
        assign(node.left(), code + "0", codes);
        assign(node.right(), code + "1", codes);
    }
}
