#include <memory>
#include <stdexcept>
#include <utility>
#include <vector>

class LinkedList {
public:
    void insert(size_t index, int value) {
        std::unique_ptr<Node>& link = link_at(index);
        link = std::make_unique<Node>(Node{value, std::move(link)});
    }

    void erase(size_t index) {
        std::unique_ptr<Node>& link = link_at(index);
        if (!link) throw std::out_of_range("No such index");
        link = std::move(link->next);
    }

    void reverse() {
        std::unique_ptr<Node> reversed;
        while (head) {
            std::unique_ptr<Node> rest = std::move(head->next);
            head->next = std::move(reversed);
            reversed = std::move(head);
            head = std::move(rest);
        }
        head = std::move(reversed);
    }

    std::vector<int> values() const {
        std::vector<int> result;
        for (Node* node = head.get(); node; node = node->next.get()) result.push_back(node->value);
        return result;
    }

private:
    struct Node {
        int value;
        std::unique_ptr<Node> next;
    };
    std::unique_ptr<Node> head;

    /** The pointer that leads to the node at this index: head or the next of its predecessor. */
    std::unique_ptr<Node>& link_at(size_t index) {
        std::unique_ptr<Node>* link = &head;
        for (; index > 0; index--) {
            if (!*link) throw std::out_of_range("No such index");
            link = &(*link)->next;
        }
        return *link;
    }
};
