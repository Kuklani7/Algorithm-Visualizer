import java.util.*;

class DoublyLinkedList {
    static class Node {
        final int value;
        private Node previous;
        private Node next;

        private Node(int value) {
            this.value = value;
        }
    }

    private Node head;
    private Node tail;

    Node insertHead(int value) {
        return insert(null, value, head);
    }

    Node insertTail(int value) {
        return insert(tail, value, null);
    }

    Node insertAfter(Node node, int value) {
        return insert(node, value, node.next);
    }

    /** Unlinks a node in O(1). Its own pointers lead to both neighbors. */
    void delete(Node node) {
        if (node.previous == null) head = node.next;
        else node.previous.next = node.next;
        if (node.next == null) tail = node.previous;
        else node.next.previous = node.previous;
    }

    List<Integer> forward() {
        List<Integer> values = new ArrayList<>();
        for (Node node = head; node != null; node = node.next) values.add(node.value);
        return values;
    }

    List<Integer> backward() {
        List<Integer> values = new ArrayList<>();
        for (Node node = tail; node != null; node = node.previous) values.add(node.value);
        return values;
    }

    private Node insert(Node before, int value, Node after) {
        Node node = new Node(value);
        node.previous = before;
        node.next = after;
        if (before == null) head = node;
        else before.next = node;
        if (after == null) tail = node;
        else after.previous = node;
        return node;
    }
}
