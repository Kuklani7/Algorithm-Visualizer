#include <cstdlib>
#include <vector>

bool is_safe(const std::vector<int>& queens, int column) {
    int row = queens.size();
    for (int r = 0; r < row; r++) {
        int distance = std::abs(queens[r] - column);
        if (distance == 0 || distance == row - r) return false;
    }
    return true;
}

void place(int n, std::vector<int>& queens, std::vector<std::vector<int>>& solutions) {
    if (static_cast<int>(queens.size()) == n) {
        solutions.push_back(queens);
        return;
    }
    for (int column = 0; column < n; column++) {
        if (!is_safe(queens, column)) continue;
        queens.push_back(column);
        place(n, queens, solutions);
        queens.pop_back();
    }
}

/** Every solution as a list with the column of the queen in each row. */
std::vector<std::vector<int>> n_queens(int n) {
    std::vector<std::vector<int>> solutions;
    std::vector<int> queens;
    place(n, queens, solutions);
    return solutions;
}
