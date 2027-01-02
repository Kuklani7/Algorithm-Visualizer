def unbounded_knapsack(weights, values, capacity):
    """Return the best value and the indices of the items used. Items may repeat."""
    best = [0] * (capacity + 1)
    choice = [None] * (capacity + 1)
    for w in range(1, capacity + 1):
        for i, weight in enumerate(weights):
            if weight <= w and values[i] + best[w - weight] > best[w]:
                best[w] = values[i] + best[w - weight]
                choice[w] = i

    used, w = [], capacity
    while choice[w] is not None:
        used.append(choice[w])
        w -= weights[choice[w]]
    return best[capacity], used
