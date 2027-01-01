import java.util.*;

class ArrayStack<T> {
    private final List<T> items = new ArrayList<>();

    void push(T value) {
        items.add(value);
    }

    T pop() {
        T top = peek();
        items.remove(items.size() - 1);
        return top;
    }

    T peek() {
        if (items.isEmpty()) throw new NoSuchElementException("The stack is empty");
        return items.get(items.size() - 1);
    }

    void clear() {
        items.clear();
    }

    int size() {
        return items.size();
    }
}
