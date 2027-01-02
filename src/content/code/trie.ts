class Node {
  children = new Map<string, Node>();
  isWord = false;
}

export class Trie {
  #root = new Node();

  insert(word: string): void {
    let node = this.#root;
    for (const letter of word) {
      let child = node.children.get(letter);
      if (!child) node.children.set(letter, (child = new Node()));
      node = child;
    }
    node.isWord = true;
  }

  has(word: string): boolean {
    return this.#find(word)?.isWord ?? false;
  }

  /** Every stored word with this prefix, in alphabetical order. */
  withPrefix(prefix: string): string[] {
    const words: string[] = [];
    const collect = (node: Node, word: string) => {
      if (node.isWord) words.push(word);
      for (const letter of [...node.children.keys()].sort())
        collect(node.children.get(letter)!, word + letter);
    };
    const start = this.#find(prefix);
    if (start) collect(start, prefix);
    return words;
  }

  /** Removes the word and all nodes that no other word needs. */
  delete(word: string): boolean {
    if (!this.has(word)) return false;
    const remove = (node: Node, i: number): boolean => {
      if (i === word.length) node.isWord = false;
      else if (remove(node.children.get(word[i])!, i + 1)) node.children.delete(word[i]);
      return !node.isWord && node.children.size === 0;
    };
    remove(this.#root, 0);
    return true;
  }

  #find(prefix: string): Node | undefined {
    let node: Node | undefined = this.#root;
    for (const letter of prefix) node = node?.children.get(letter);
    return node;
  }
}
