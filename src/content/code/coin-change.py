def coin_change(coins, amount):
    """Return the fewest coins that add up to amount, or None."""
    fewest = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                fewest[a] = min(fewest[a], fewest[a - coin] + 1)
    return None if fewest[amount] == float("inf") else fewest[amount]
