#include <vector>

class DoublyLinkedList {
public:
    struct Node {
        int value;
        Node* previous;
        Node* next;
    };

    DoublyLinkedList() = default;
    DoublyLinkedList(const DoublyLinkedList&) = delete;
    DoublyLinkedList& operator=(const DoublyLinkedList&) = delete;
    ~DoublyLinkedList() {
        while (head) erase(head);
    }

    Node* insert_head(int value) { return insert(nullptr, value, head); }
    Node* insert_tail(int value) { return insert(tail, value, nullptr); }
    Node* insert_after(Node* node, int value) { return insert(node, value, node->next); }

    /** Unlinks a node in O(1). Its own pointers lead to both neighbors. */
    void erase(Node* node) {
        (node->previous ? node->previous->next : head) = node->next;
        (node->next ? node->next->previous : tail) = node->previous;
        delete node;
    }

    std::vector<int> forward() const {
        std::vector<int> values;
        for (Node* node = head; node; node = node->next) values.push_back(node->value);
        return values;
    }

    std::vector<int> backward() const {
        std::vector<int> values;
        for (Node* node = tail; node; node = node->previous) values.push_back(node->value);
        return values;
    }

private:
    Node* head = nullptr;
    Node* tail = nullptr;

    Node* insert(Node* before, int value, Node* after) {
        Node* node = new Node{value, before, after};
        (before ? before->next : head) = node;
        (after ? after->previous : tail) = node;
        return node;
    }
};
