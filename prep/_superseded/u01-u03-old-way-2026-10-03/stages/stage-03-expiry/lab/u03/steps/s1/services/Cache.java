package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import models.Entry;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/** Step 1: stage two's cache, and a deadline per entry read off the wall clock. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Entry<K, V>> map = new HashMap<>();
    private EvictionPolicy<K> policy;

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

    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> e = map.get(key);
        if (e == null) return null;
        policy.onRead(key);
        if (System.currentTimeMillis() >= e.deadline) return null;   // expired
        return e.value;
    }

    /** An entry stored this way never expires. */
    public void put(K key, V value) {
        put(key, value, 0);
    }

    /** The entry expires `ttl` milliseconds from now. 0 means never. */
    public void put(K key, V value, long ttl) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        if (ttl < 0) throw new IllegalArgumentException("ttl must not be negative");
        long deadline = ttl == 0 ? Entry.NEVER : System.currentTimeMillis() + ttl;
        Entry<K, V> e = map.get(key);
        if (e != null) {
            e.value = value;
            e.deadline = deadline;
            policy.onWrite(key);
            return;
        }
        if (map.size() == capacity) {
            map.remove(policy.evict());
        }
        e = new Entry<>(key, value);
        e.deadline = deadline;
        map.put(key, e);
        policy.onInsert(key);
    }

    public int size() {
        return map.size();
    }

    public void setPolicy(EvictionPolicy<K> next) {
        unused(next);
        List<K> held = policy.keys();   // next to leave is last
        for (int i = held.size() - 1; i >= 0; i--) {
            next.onInsert(held.get(i));
        }
        policy = next;
    }

    private EvictionPolicy<K> unused(EvictionPolicy<K> rule) {
        Objects.requireNonNull(rule, "policy");
        if (!rule.keys().isEmpty()) {
            throw new IllegalArgumentException("the rule already holds keys");
        }
        return rule;
    }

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
        seen.put("listKeys", listKeys);
        seen.put("listValues", listValues);
        return seen;
    }
}
