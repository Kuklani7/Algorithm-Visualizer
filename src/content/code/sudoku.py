def solve_sudoku(board):
    """Fill the zeros of a 9 x 9 board in place. Return False if there is no solution."""

    def candidates(row, column):
        used = set(board[row]) | {board[r][column] for r in range(9)}
        top, left = row - row % 3, column - column % 3
        for r in range(top, top + 3):
            used.update(board[r][left : left + 3])
        return [digit for digit in range(1, 10) if digit not in used]

    empty = [(r, c) for r in range(9) for c in range(9) if board[r][c] == 0]
    if not empty:
        return True
    row, column = min(empty, key=lambda cell: len(candidates(*cell)))
    for digit in candidates(row, column):
        board[row][column] = digit
        if solve_sudoku(board):
            return True
    board[row][column] = 0
    return False
