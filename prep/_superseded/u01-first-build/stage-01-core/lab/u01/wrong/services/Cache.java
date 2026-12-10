package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import models.Audit;
import models.Entry;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/** WRONG ON PURPOSE. The same cache, except that put makes room before it looks. */
public final class Cache<K, V> {
    private final int capacity;
    private final Map<K, Entry<K, V>> index = new HashMap<>();
    private final EvictionPolicy<K, V> policy;

    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());
    }

    public Cache(int capacity, EvictionPolicy<K, V> policy) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity below 1: " + capacity);
        }
        this.capacity = capacity;
        this.policy = Objects.requireNonNull(policy, "policy");
    }

    /** O(1). Returns null for a miss; a held value is never null. */
    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> held = index.get(key);
        if (held == null) return null;
        policy.onRead(held);
        return held.value;
    }

    /** O(1), and wrong: it evicts before it looks. */
    public void put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");

        // Mutate: the cache is full, so somebody leaves.
        if (index.size() == capacity) {
            leave(policy.coldFirst().next());
        }

        // Decide, too late: was this key held all along?
        Entry<K, V> held = index.get(key);
        if (held != null) {
            held.value = value;
            policy.onWrite(held);
            return;
        }
        Entry<K, V> entry = new Entry<>(key, value);
        index.put(key, entry);
        policy.onInsert(entry);
    }

    public int size() {
        return index.size();
    }

    public int capacity() {
        return capacity;
    }

    /** O(n), for tests only: what the index holds and what the rule orders. */
    public Audit<K> audit() {
        List<K> ordered = new ArrayList<>();
        for (Iterator<Entry<K, V>> it = policy.coldFirst(); it.hasNext(); ) {
            ordered.add(it.next().key);
        }
        return new Audit<>(capacity, List.copyOf(index.keySet()), ordered);
    }

    /** The one way out: both halves lose the entry together. */
    private void leave(Entry<K, V> entry) {
        index.remove(entry.key);
        policy.onRemove(entry);
    }
}
