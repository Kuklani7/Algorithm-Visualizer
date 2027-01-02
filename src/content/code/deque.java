import java.util.*;

/** A double-ended queue in a circular array that grows when it is full. */
class CircularDeque {
    private int[] slots = new int[4];
    private int front;
    private int size;

    void pushFront(int value) {
        growIfFull();
        front = Math.floorMod(front - 1, slots.length);
        slots[front] = value;
        size++;
    }

    void pushBack(int value) {
        growIfFull();
        slots[(front + size) % slots.length] = value;
        size++;
    }

    int popFront() {
        if (size == 0) throw new NoSuchElementException("The deque is empty");
        int value = slots[front];
        front = (front + 1) % slots.length;
        size--;
        return value;
    }

    int popBack() {
        if (size == 0) throw new NoSuchElementException("The deque is empty");
        size--;
        return slots[(front + size) % slots.length];
    }

    int size() {
        return size;
    }

    private void growIfFull() {
        if (size < slots.length) return;
        int[] larger = new int[2 * slots.length];
        for (int i = 0; i < size; i++) larger[i] = slots[(front + i) % slots.length];
        slots = larger;
        front = 0;
    }
}
