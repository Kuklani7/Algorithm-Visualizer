import heapq
from collections import Counter
from itertools import count


def huffman_codes(text):
    """Return a prefix-free code for every character of text."""
    order = count()  # Breaks ties, so trees are never compared.
    heap = [(n, next(order), char) for char, n in Counter(text).items()]
    heapq.heapify(heap)
    if len(heap) == 1:
        return {heap[0][2]: "0"}
    while len(heap) > 1:
        n1, _, left = heapq.heappop(heap)
        n2, _, right = heapq.heappop(heap)
        heapq.heappush(heap, (n1 + n2, next(order), (left, right)))

    codes = {}

    def assign(node, code):
        if isinstance(node, str):
            codes[node] = code
        else:
            assign(node[0], code + "0")
            assign(node[1], code + "1")

    if heap:
        assign(heap[0][2], "")
    return codes
