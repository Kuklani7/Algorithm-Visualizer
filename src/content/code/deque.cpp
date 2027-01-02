#include <stdexcept>
#include <utility>
#include <vector>

/** A double-ended queue in a circular array that grows when it is full. */
class Deque {
public:
    void push_front(int value) {
        grow_if_full();
        // Adding the capacity first avoids going below zero.
        front = (front + slots.size() - 1) % slots.size();
        slots[front] = value;
        count++;
    }

    void push_back(int value) {
        grow_if_full();
        slots[(front + count) % slots.size()] = value;
        count++;
    }

    int pop_front() {
        if (count == 0) throw std::out_of_range("The deque is empty");
        int value = slots[front];
        front = (front + 1) % slots.size();
        count--;
        return value;
    }

    int pop_back() {
        if (count == 0) throw std::out_of_range("The deque is empty");
        count--;
        return slots[(front + count) % slots.size()];
    }

    size_t size() const { return count; }

private:
    std::vector<int> slots = std::vector<int>(4);
    size_t front = 0, count = 0;

    void grow_if_full() {
        if (count < slots.size()) return;
        std::vector<int> larger(2 * slots.size());
        for (size_t i = 0; i < count; i++) larger[i] = slots[(front + i) % slots.size()];
        slots = std::move(larger);
        front = 0;
    }
};
