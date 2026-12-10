package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.function.LongSupplier;
import models.Entry;
import models.ExpiryHeap;
import strategies.AfterWrite;
import strategies.EvictionPolicy;
import strategies.ExpiryPolicy;
import strategies.LruPolicy;

/**
 * Holds at most `capacity` entries. When full, its rule says which key leaves. An
 * entry may have a time to live: from its deadline on it is a miss, and it leaves.
 */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Entry<K, V>> map = new HashMap<>();
    private EvictionPolicy<K> policy;
    private final LongSupplier clock;    // asked for "now", in ticks
    private final long defaultTtl;       // for a put that names none; 0: never
    private final ExpiryPolicy expiry;   // which events move a deadline
    private final ExpiryHeap<K> heap = new ExpiryHeap<>();

    /** The rule is least recently used unless another is given. */
    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());
    }

    /** With no clock and no time to live, nothing ever expires. */
    public Cache(int capacity, EvictionPolicy<K> policy) {
        this(capacity, policy, () -> 0L, 0, new AfterWrite());
    }

    public Cache(int capacity, EvictionPolicy<K> policy, LongSupplier clock,
            long ttl, ExpiryPolicy expiry) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.policy = unused(policy);
        this.clock = Objects.requireNonNull(clock, "clock");
        this.defaultTtl = notNegative(ttl);
        this.expiry = Objects.requireNonNull(expiry, "expiry");
    }

    /**
     * O(1), or O(log n) when a read moves the deadline. The value, or null for a
     * miss. An expired entry is a miss: it leaves, and the rule hears no read.
     */
    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> e = map.get(key);
        if (e == null) return null;
        long now = clock.getAsLong();
        if (now >= e.deadline) {
            drop(key);
            return null;
        }
        policy.onRead(key);
        arm(e, expiry.afterRead(now, e.ttl, e.deadline));
        return e.value;
    }

    /** Stores or replaces, with the time to live the cache was made with. */
    public void put(K key, V value) {
        put(key, value, defaultTtl);
    }

    /**
     * O(log n) with a time to live, plus the expired entries it clears on the way.
     * This entry expires `ttl` ticks after the events its expiry policy counts.
     */
    public void put(K key, V value, long ttl) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        notNegative(ttl);
        sweep(Integer.MAX_VALUE);   // the expired leave before anyone is evicted
        Entry<K, V> e = map.get(key);
        if (e != null) {
            e.value = value;
            policy.onWrite(key);
        } else {
            if (map.size() == capacity) {
                map.remove(policy.evict());
            }
            e = new Entry<>(key, value);
            map.put(key, e);
            policy.onInsert(key);
        }
        e.ttl = ttl;
        arm(e, expiry.afterWrite(clock.getAsLong(), ttl));
    }

    /**
     * Removes expired entries, earliest deadline first. It takes at most `maxWork`
     * pairs off the heap, so one call costs O(maxWork log n). Returns how many
     * entries left.
     */
    public int sweep(int maxWork) {
        long now = clock.getAsLong();
        int left = 0;
        for (int work = 0; work < maxWork; work++) {
            ExpiryHeap.Pair<K> due = heap.pollDue(now);
            if (due == null) break;
            Entry<K, V> e = map.get(due.key);
            if (e == null || e.deadline != due.deadline) {
                continue;   // a stale pair
            }
            drop(due.key);
            left++;
        }
        return left;
    }

    /**
     * O(n). The mean of the values of the live entries; 0 when there are none. An
     * expired entry that nothing has cleared yet is skipped. Changes nothing.
     */
    public double getAverage() {
        long now = clock.getAsLong();
        double sum = 0;
        int live = 0;
        for (Entry<K, V> e : map.values()) {
            if (now >= e.deadline) continue;
            sum += ((Number) e.value).doubleValue();
            live++;
        }
        return live == 0 ? 0 : sum / live;
    }

    /** Entries held. It may count an expired entry that nothing has cleared yet. */
    public int size() {
        return map.size();
    }

    /**
     * O(n), and rare. Changes the rule of a running cache. Every live entry stays.
     * The new rule is told of each held key as if it had just been stored, in the
     * order the old rule would have let them go.
     */
    public void setPolicy(EvictionPolicy<K> next) {
        unused(next);
        sweep(Integer.MAX_VALUE);       // the new rule never hears of the expired
        List<K> held = policy.keys();   // next to leave is last
        for (int i = held.size() - 1; i >= 0; i--) {
            next.onInsert(held.get(i));
        }
        policy = next;
    }

    /** The one way an entry leaves when the rule did not choose it. */
    private void drop(K key) {
        map.remove(key);
        policy.remove(key);
    }

    /** Gives the entry its deadline, and the heap a pair that says so. */
    private void arm(Entry<K, V> e, long deadline) {
        if (deadline == e.deadline) return;
        e.deadline = deadline;
        if (deadline != Entry.NEVER) heap.add(deadline, e.key);
    }

    private static long notNegative(long ttl) {
        if (ttl < 0) throw new IllegalArgumentException("ttl must not be negative");
        return ttl;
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
        Map<K, Long> deadlines = new TreeMap<>();   // only entries that have one
        for (Entry<K, V> e : map.values()) {
            if (e.deadline == Entry.NEVER) continue;
            deadlines.put(e.key, e.deadline);
        }
        List<String> pairs = new ArrayList<>();     // "deadline:key"
        for (ExpiryHeap.Pair<K> pair : heap.pairs()) {
            pairs.add(pair.deadline + ":" + pair.key);
        }
        Map<String, Object> seen = new HashMap<>();
        seen.put("capacity", capacity);
        seen.put("rule", policy.getClass().getSimpleName());
        seen.put("mapKeys", new ArrayList<>(map.keySet()));
        seen.put("listKeys", listKeys);        // the rule's keys; last leaves next
        seen.put("listValues", listValues);    // in the same order
        seen.put("now", clock.getAsLong());
        seen.put("deadlines", deadlines);
        seen.put("heap", pairs);
        return seen;
    }
}
