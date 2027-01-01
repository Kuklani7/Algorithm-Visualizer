def bubble_sort(a):
    end = len(a) - 1
    while end > 0:
        last_swap = 0
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                last_swap = j
        end = last_swap  # Everything after the last swap is already in place.
