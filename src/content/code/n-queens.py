def n_queens(n):
    """Return every solution as a list with the column of the queen in each row."""
    solutions, queens = [], []
    columns, falling, rising = set(), set(), set()

    def place(row):
        if row == n:
            solutions.append(queens[:])
            return
        for column in range(n):
            # Squares on one diagonal share row - column or row + column.
            if column in columns or row - column in falling or row + column in rising:
                continue
            queens.append(column)
            columns.add(column), falling.add(row - column), rising.add(row + column)
            place(row + 1)
            queens.pop()
            columns.remove(column), falling.remove(row - column), rising.remove(row + column)

    place(0)
    return solutions
