def house_robber(values):
    """Return the largest sum without taking two neighboring values."""
    before_last, last = 0, 0
    for value in values:
        before_last, last = last, max(last, before_last + value)
    return last
