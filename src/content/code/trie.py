class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_word = False


class Trie:
    def __init__(self):
        self._root = TrieNode()

    def insert(self, word):
        node = self._root
        for letter in word:
            node = node.children.setdefault(letter, TrieNode())
        node.is_word = True

    def search(self, word):
        node = self._find(word)
        return node is not None and node.is_word

    def with_prefix(self, prefix):
        words = []

        def collect(node, word):
            if node.is_word:
                words.append(word)
            for letter in sorted(node.children):
                collect(node.children[letter], word + letter)

        start = self._find(prefix)
        if start:
            collect(start, prefix)
        return words

    def delete(self, word):
        path = [self._root]
        for letter in word:
            if letter not in path[-1].children:
                return False
            path.append(path[-1].children[letter])
        if not path[-1].is_word:
            return False
        path[-1].is_word = False
        for i in range(len(word), 0, -1):
            if path[i].children or path[i].is_word:
                break  # Another word still needs this node.
            del path[i - 1].children[word[i - 1]]
        return True

    def _find(self, prefix):
        node = self._root
        for letter in prefix:
            node = node.children.get(letter)
            if node is None:
                return None
        return node
