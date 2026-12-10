package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import models.Entry;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/** Holds at most `capacity` entries. When full, its rule says which key leaves. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Entry<K, V>> map = new HashMap<>();
    private final EvictionPolicy<K> policy;

    /** The rule is least recently used unless another is given. */
    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());
    }

    public Cache(int capacity, EvictionPolicy<K> policy) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.policy = Objects.requireNonNull(policy, "policy");
    }

    /** O(1). The value, or null for a miss. A hit counts as a use. */
    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> e = map.get(key);
        if (e == null) return null;
        policy.onUse(key);
        return e.value;
    }

    /** O(1). Stores or replaces. Replacing a value counts as a use. */
    public void put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        Entry<K, V> e = map.get(key);
        if (e != null) {
            e.value = value;
            policy.onUse(key);
            return;
        }
        if (map.size() == capacity) {
            map.remove(policy.evict());
        }
        map.put(key, new Entry<>(key, value));
        policy.onInsert(key);
    }

    public int size() {
        return map.size();
    }

    /** For the checks, not for callers: a copy of what is held. Changes nothing. */
    public Map<String, Object> audit() {
        List<K> listKeys = policy.keys();
        List<V> listValues = new ArrayList<>();
        for (K key : listKeys) {
            Entry<K, V> e = map.get(key);
            listValues.add(e == null ? null : e.value);
        }
        Map<String, Object> seen = new HashMap<>();
        seen.put("capacity", capacity);
        seen.put("mapKeys", new ArrayList<>(map.keySet()));
        seen.put("listKeys", listKeys);        // the rule's keys; last leaves next
        seen.put("listValues", listValues);    // in the same order
        return seen;
    }
}
