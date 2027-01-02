#include <map>
#include <string>
#include <vector>

class Trie {
public:
    void insert(const std::string& word) {
        Node* node = &root;
        for (char letter : word) node = &node->children[letter];
        node->is_word = true;
    }

    bool contains(const std::string& word) const {
        const Node* node = find(word);
        return node && node->is_word;
    }

    /** Every stored word with this prefix, in alphabetical order. */
    std::vector<std::string> with_prefix(const std::string& prefix) const {
        std::vector<std::string> words;
        if (const Node* node = find(prefix)) collect(*node, prefix, words);
        return words;
    }

    /** Removes the word and all nodes that no other word needs. */
    bool erase(const std::string& word) {
        if (!contains(word)) return false;
        erase(root, word, 0);
        return true;
    }

private:
    struct Node {
        std::map<char, Node> children;
        bool is_word = false;
    };
    Node root;

    const Node* find(const std::string& prefix) const {
        const Node* node = &root;
        for (char letter : prefix) {
            auto next = node->children.find(letter);
            if (next == node->children.end()) return nullptr;
            node = &next->second;
        }
        return node;
    }

    static void collect(const Node& node, const std::string& word, std::vector<std::string>& words) {
        if (node.is_word) words.push_back(word);
        for (const auto& [letter, child] : node.children) collect(child, word + letter, words);
    }

    /** Returns whether the node is no longer needed. */
    static bool erase(Node& node, const std::string& word, size_t i) {
        if (i == word.size()) node.is_word = false;
        else if (erase(node.children[word[i]], word, i + 1)) node.children.erase(word[i]);
        return !node.is_word && node.children.empty();
    }
};
