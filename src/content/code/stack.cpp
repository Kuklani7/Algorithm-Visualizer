#include <stdexcept>
#include <vector>

class Stack {
public:
    void push(int value) { items.push_back(value); }

    int pop() {
        int value = peek();
        items.pop_back();
        return value;
    }

    int peek() const {
        if (items.empty()) throw std::out_of_range("The stack is empty");
        return items.back();
    }

    size_t size() const { return items.size(); }

private:
    std::vector<int> items;
};
