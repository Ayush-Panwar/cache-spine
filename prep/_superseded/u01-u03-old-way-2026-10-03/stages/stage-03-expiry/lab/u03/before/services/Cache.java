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
    private EvictionPolicy<K> policy;

    /** The rule is least recently used unless another is given. */
    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());
    }

    public Cache(int capacity, EvictionPolicy<K> policy) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.policy = unused(policy);
    }

    /** O(1). The value, or null for a miss. A hit is told to the rule. */
    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> e = map.get(key);
        if (e == null) return null;
        policy.onRead(key);
        return e.value;
    }

    /** O(1). Stores or replaces. The rule is told which of the two it was. */
    public void put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        Entry<K, V> e = map.get(key);
        if (e != null) {
            e.value = value;
            policy.onWrite(key);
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

    /**
     * O(n), and rare. Changes the rule of a running cache. Every key stays. The new
     * rule is told of each held key as if it had just been stored, in the order the
     * old rule would have let them go.
     */
    public void setPolicy(EvictionPolicy<K> next) {
        unused(next);
        List<K> held = policy.keys();   // next to leave is last
        for (int i = held.size() - 1; i >= 0; i--) {
            next.onInsert(held.get(i));
        }
        policy = next;
    }

    /** A rule that already holds keys would disagree with the map at once. */
    private EvictionPolicy<K> unused(EvictionPolicy<K> rule) {
        Objects.requireNonNull(rule, "policy");
        if (!rule.keys().isEmpty()) {
            throw new IllegalArgumentException("the rule already holds keys");
        }
        return rule;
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
        seen.put("rule", policy.getClass().getSimpleName());
        seen.put("mapKeys", new ArrayList<>(map.keySet()));
        seen.put("listKeys", listKeys);        // the rule's keys; last leaves next
        seen.put("listValues", listValues);    // in the same order
        return seen;
    }
}
