def subsets(items):
    """Return all 2^n subsets."""
    result, chosen = [], []

    def decide(i):
        if i == len(items):
            result.append(chosen[:])
            return
        chosen.append(items[i])
        decide(i + 1)
        chosen.pop()
        decide(i + 1)

    decide(0)
    return result
