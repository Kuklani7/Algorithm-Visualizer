import java.util.*;

class SinglyLinkedList {
    private static class Node {
        final int value;
        Node next;

        Node(int value, Node next) {
            this.value = value;
            this.next = next;
        }
    }

    private Node head;

    void insert(int index, int value) {
        if (index == 0) {
            head = new Node(value, head);
        } else {
            Node before = node(index - 1);
            before.next = new Node(value, before.next);
        }
    }

    void delete(int index) {
        Node target = node(index);
        if (index == 0) head = target.next;
        else node(index - 1).next = target.next;
    }

    int search(int value) {
        int index = 0;
        for (Node node = head; node != null; node = node.next, index++) {
            if (node.value == value) return index;
        }
        return -1;
    }

    void reverse() {
        Node previous = null;
        Node current = head;
        while (current != null) {
            Node next = current.next;
            current.next = previous;
            previous = current;
            current = next;
        }
        head = previous;
    }

    List<Integer> toList() {
        List<Integer> values = new ArrayList<>();
        for (Node node = head; node != null; node = node.next) values.add(node.value);
        return values;
    }

    private Node node(int index) {
        Node node = head;
        for (int i = 0; node != null && i < index; i++) node = node.next;
        if (node == null || index < 0) throw new IndexOutOfBoundsException(index);
        return node;
    }
}
