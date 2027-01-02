def cut_rod(prices):
    """prices[i] is the price of length i + 1. Return the best total and the pieces."""
    n = len(prices)
    best = [0] * (n + 1)
    first = [0] * (n + 1)
    for length in range(1, n + 1):
        best[length] = -1
        for piece in range(1, length + 1):
            total = prices[piece - 1] + best[length - piece]
            if total > best[length]:
                best[length], first[length] = total, piece

    pieces, length = [], n
    while length > 0:
        pieces.append(first[length])
        length -= first[length]
    return best[n], pieces
