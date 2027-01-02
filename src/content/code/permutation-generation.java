import java.util.*;

class PermutationGeneration {
    static <T> List<List<T>> permutations(List<T> items) {
        List<List<T>> result = new ArrayList<>();
        fill(items, new boolean[items.size()], new ArrayList<>(), result);
        return result;
    }

    private static <T> void fill(List<T> items, boolean[] used, List<T> order, List<List<T>> result) {
        if (order.size() == items.size()) {
            result.add(new ArrayList<>(order));
            return;
        }
        for (int i = 0; i < items.size(); i++) {
            if (used[i]) continue;
            used[i] = true;
            order.add(items.get(i));
            fill(items, used, order, result);
            order.removeLast();
            used[i] = false;
        }
    }
}
