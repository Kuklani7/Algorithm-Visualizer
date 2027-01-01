import java.util.*;

class MinHeap {
    private final List<Integer> items;

    MinHeap(Collection<Integer> values) {
        items = new ArrayList<>(values);
        for (int i = items.size() / 2 - 1; i >= 0; i--) siftDown(i);
    }

    void insert(int value) {
        items.add(value);
        int i = items.size() - 1;
        while (i > 0 && items.get(i) < items.get((i - 1) / 2)) {
            Collections.swap(items, i, (i - 1) / 2);
            i = (i - 1) / 2;
        }
    }

    int extractMin() {
        if (items.isEmpty()) throw new NoSuchElementException("The heap is empty");
        int root = items.get(0);
        int last = items.remove(items.size() - 1);
        if (!items.isEmpty()) {
            items.set(0, last);
            siftDown(0);
        }
        return root;
    }

    int size() {
        return items.size();
    }

    private void siftDown(int i) {
        while (2 * i + 1 < items.size()) {
            int child = 2 * i + 1;
            if (child + 1 < items.size() && items.get(child + 1) < items.get(child)) child++;
            if (items.get(i) <= items.get(child)) return;
            Collections.swap(items, i, child);
            i = child;
        }
    }
}
