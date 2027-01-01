def fractional_knapsack(items, capacity):
    """items holds (weight, value) with positive weights. Items can be split."""
    total = 0.0
    for weight, value in sorted(items, key=lambda i: i[1] / i[0], reverse=True):
        taken = min(weight, capacity)
        total += value * taken / weight
        capacity -= taken
        if capacity == 0:
            break
    return total
