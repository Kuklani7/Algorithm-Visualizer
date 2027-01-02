export class UnionFind {
  #parent: number[];
  #rank: number[];
  components: number;

  constructor(n: number) {
    this.#parent = Array.from({ length: n }, (_, i) => i);
    this.#rank = Array(n).fill(0);
    this.components = n;
  }

  find(x: number): number {
    if (this.#parent[x] !== x) this.#parent[x] = this.find(this.#parent[x]); // Path compression.
    return this.#parent[x];
  }

  /** Merges two sets. Returns false if they were already the same. */
  union(x: number, y: number): boolean {
    let [a, b] = [this.find(x), this.find(y)];
    if (a === b) return false;
    if (this.#rank[a] < this.#rank[b]) [a, b] = [b, a];
    this.#parent[b] = a;
    if (this.#rank[a] === this.#rank[b]) this.#rank[a]++;
    this.components--;
    return true;
  }
}
