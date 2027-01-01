import java.util.*;

class FractionalKnapsack {
    record Item(int weight, int value) {
        double ratio() {
            return (double) value / weight;
        }
    }

    /** Best total value when items with positive weights can be split. */
    static double bestValue(List<Item> items, int capacity) {
        List<Item> sorted = new ArrayList<>(items);
        sorted.sort(Comparator.comparingDouble(Item::ratio).reversed());
        double total = 0;
        for (Item item : sorted) {
            int taken = Math.min(item.weight(), capacity);
            total += (double) item.value() * taken / item.weight();
            capacity -= taken;
            if (capacity == 0) break;
        }
        return total;
    }
}
