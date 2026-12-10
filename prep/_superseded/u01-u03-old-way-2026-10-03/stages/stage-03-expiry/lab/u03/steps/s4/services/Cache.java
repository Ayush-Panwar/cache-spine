package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.LongSupplier;
import models.Entry;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/** Step 4: an expired entry leaves the map AND the rule. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Entry<K, V>> map = new HashMap<>();
    private EvictionPolicy<K> policy;
    private final LongSupplier clock;   // asked for "now", in ticks

    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());
    }

    /** With no clock given, time stands still at 0. */
    public Cache(int capacity, EvictionPolicy<K> policy) {
        this(capacity, policy, () -> 0L);
    }

    public Cache(int capacity, EvictionPolicy<K> policy, LongSupplier clock) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.policy = unused(policy);
        this.clock = Objects.requireNonNull(clock, "clock");
    }

    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> e = map.get(key);
        if (e == null) return null;
        if (clock.getAsLong() >= e.deadline) {
            drop(key);   // expired: it leaves
            return null;
        }
        policy.onRead(key);
        return e.value;
    }

    /** An entry stored this way never expires. */
    public void put(K key, V value) {
        put(key, value, 0);
    }

    /** The entry expires `ttl` ticks from now. 0 means never. */
    public void put(K key, V value, long ttl) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        if (ttl < 0) throw new IllegalArgumentException("ttl must not be negative");
        long deadline = ttl == 0 ? Entry.NEVER : clock.getAsLong() + ttl;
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

    /** An exit the rule did not choose. */
    private void drop(K key) {
        map.remove(key);
        policy.remove(key);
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
