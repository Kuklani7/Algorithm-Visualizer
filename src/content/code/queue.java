import java.util.NoSuchElementException;

class CircularQueue {
    private final int[] slots;
    private int front = 0;
    private int size = 0;

    CircularQueue(int capacity) {
        slots = new int[capacity];
    }

    void enqueue(int value) {
        if (size == slots.length) throw new IllegalStateException("The queue is full");
        slots[(front + size) % slots.length] = value;
        size++;
    }

    int dequeue() {
        int value = peek();
        front = (front + 1) % slots.length;
        size--;
        return value;
    }

    int peek() {
        if (size == 0) throw new NoSuchElementException("The queue is empty");
        return slots[front];
    }

    int size() {
        return size;
    }
}
