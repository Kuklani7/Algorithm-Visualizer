#include <list>
#include <optional>
#include <string>
#include <utility>
#include <vector>

/** A hash table with separate chaining. It doubles when it has more entries than buckets. */
class HashTable {
public:
    std::optional<int> get(const std::string& key) const {
        for (const auto& [k, value] : buckets[index(key)]) {
            if (k == key) return value;
        }
        return std::nullopt;
    }

    void put(const std::string& key, int value) {
        for (auto& [k, old] : buckets[index(key)]) {
            if (k == key) {
                old = value;
                return;
            }
        }
        if (count == buckets.size()) grow();
        buckets[index(key)].emplace_back(key, value);
        count++;
    }

    bool erase(const std::string& key) {
        auto& bucket = buckets[index(key)];
        for (auto entry = bucket.begin(); entry != bucket.end(); ++entry) {
            if (entry->first == key) {
                bucket.erase(entry);
                count--;
                return true;
            }
        }
        return false;
    }

    size_t size() const { return count; }

private:
    using Bucket = std::list<std::pair<std::string, int>>;
    std::vector<Bucket> buckets = std::vector<Bucket>(4);
    size_t count = 0;

    size_t index(const std::string& key) const {
        unsigned hash = 0;
        for (unsigned char c : key) hash = hash * 31 + c;
        return hash % buckets.size();
    }

    void grow() {
        std::vector<Bucket> old(2 * buckets.size());
        std::swap(old, buckets);
        for (Bucket& bucket : old) {
            for (auto& entry : bucket) buckets[index(entry.first)].push_back(std::move(entry));
        }
    }
};
