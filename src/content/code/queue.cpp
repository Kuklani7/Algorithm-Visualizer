#include <stdexcept>
#include <vector>

/** A queue in a circular array with a fixed capacity. */
class CircularQueue {
public:
    explicit CircularQueue(size_t capacity) : slots(capacity) {}

    void enqueue(int value) {
        if (count == slots.size()) throw std::overflow_error("The queue is full");
        slots[(front + count) % slots.size()] = value;
        count++;
    }

    int dequeue() {
        if (count == 0) throw std::out_of_range("The queue is empty");
        int value = slots[front];
        front = (front + 1) % slots.size();
        count--;
        return value;
    }

    size_t size() const { return count; }

private:
    std::vector<int> slots;
    size_t front = 0, count = 0;
};
