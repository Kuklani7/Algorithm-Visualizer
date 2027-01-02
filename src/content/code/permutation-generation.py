def permutations(items):
    """Return all n! orders."""
    result, order = [], []
    used = [False] * len(items)

    def fill():
        if len(order) == len(items):
            result.append(order[:])
            return
        for i, item in enumerate(items):
            if not used[i]:
                used[i] = True
                order.append(item)
                fill()
                order.pop()
                used[i] = False

    fill()
    return result
