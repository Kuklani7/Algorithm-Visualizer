import java.util.*;

class SubsetGeneration {
    static <T> List<List<T>> subsets(List<T> items) {
        List<List<T>> result = new ArrayList<>();
        decide(items, 0, new ArrayList<>(), result);
        return result;
    }

    private static <T> void decide(List<T> items, int i, List<T> chosen, List<List<T>> result) {
        if (i == items.size()) {
            result.add(new ArrayList<>(chosen));
            return;
        }
        chosen.add(items.get(i));
        decide(items, i + 1, chosen, result);
        chosen.removeLast();
        decide(items, i + 1, chosen, result);
    }
}
