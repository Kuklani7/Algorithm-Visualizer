/** A hash table with separate chaining. It doubles when it has more entries than buckets. */
export class HashTable<V> {
  #buckets: [key: string, value: V][][] = Array.from({ length: 4 }, () => []);
  #size = 0;

  get size() {
    return this.#size;
  }

  get(key: string): V | undefined {
    return this.#bucket(key).find(([k]) => k === key)?.[1];
  }

  set(key: string, value: V): void {
    const entry = this.#bucket(key).find(([k]) => k === key);
    if (entry) {
      entry[1] = value;
      return;
    }
    if (this.#size === this.#buckets.length) this.#resize(2 * this.#buckets.length);
    this.#bucket(key).push([key, value]);
    this.#size++;
  }

  delete(key: string): boolean {
    const bucket = this.#bucket(key);
    const at = bucket.findIndex(([k]) => k === key);
    if (at === -1) return false;
    bucket.splice(at, 1);
    this.#size--;
    return true;
  }

  #bucket(key: string) {
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return this.#buckets[hash % this.#buckets.length];
  }

  #resize(capacity: number): void {
    const entries = this.#buckets.flat();
    this.#buckets = Array.from({ length: capacity }, () => []);
    for (const entry of entries) this.#bucket(entry[0]).push(entry);
  }
}
