package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.Audit;
import models.Clock;
import models.ExpiryHeap;
import models.Node;
import strategies.EvictionPolicy;
import strategies.ExpiryPolicy;

/**
 * The cache: a map from each key to its node, and an order over the nodes that says
 * which one
 * leaves when there is no room.
 * The order belongs to the eviction rule, which is handed each node.
 */
public class Cache<K, V> {
    public static final long NO_TTL = 0;
    private static final long NEVER = Long.MAX_VALUE;
    // expired entries cleared by one write, at most
    private static final int PURGE = 16;

    private int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private EvictionPolicy<K, V> policy;
    private final Clock clock;
    private final long defaultTtl;
    private final ExpiryPolicy expiry;
    private final ExpiryHeap<K, V> heap = new ExpiryHeap<>();
    // the sum of the values the map holds, kept as entries come and go
    private double sum;

    public Cache(int capacity) {
        this(new CacheBuilder<K, V>().capacity(capacity));
    }

    public Cache(int capacity, EvictionPolicy<K, V> policy) {
        this(new CacheBuilder<K, V>().capacity(capacity).policy(() -> policy));
    }

    Cache(CacheBuilder<K, V> b) {
        if (b.capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = b.capacity;
        this.clock = b.clock;
        this.defaultTtl = b.defaultTtl;
        this.expiry = b.expiry;
        this.policy = b.policy.get();
    }

    // ---- reading ----

    public V get(K key) {
        Node<K, V> node = find(key);
        if (node != null) {
            policy.onAccess(node);
            if (node.ttl > 0) {
                node.expiresAt = expiry.afterRead(clock.now(), node.ttl,
                        node.expiresAt);
            }
            return node.value;
        }
        return null;
    }

    public int size() {
        return map.size();
    }

    /** The keys, the one that would be evicted first at the front. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> node : policy.coldFirst()) keys.add(node.key);
        return keys;
    }

    /**
     * The node for this key if it is live. An expired one leaves here, and counts
     * as absent.
     */
    private Node<K, V> find(K key) {
        Node<K, V> node = map.get(key);
        if (node == null || node.expiresAt > clock.now()) return node;
        map.remove(key);
        policy.onRemove(node);
        sum -= number(node.value);
        return null;
    }

    // ---- writing ----

    public void put(K key, V value) {
        put(key, value, defaultTtl);
    }

    public void put(K key, V value, long ttl) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        expireDue(PURGE);
        Node<K, V> node = find(key);
        if (node == null && map.size() == capacity) {
            Node<K, V> victim = policy.coldFirst().iterator().next();
            policy.onRemove(victim);
            map.remove(victim.key);
            sum -= number(victim.value);
        }
        long earlier = node == null ? NEVER : node.expiresAt;
        if (node != null) {
            sum += number(value) - number(node.value);
            node.value = value;
            policy.onAccess(node);
            node.ttl = ttl;
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterUpdate(clock.now(), ttl,
                    node.expiresAt);
        } else {
            node = new Node<>(key, value);
            node.ttl = ttl;
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterCreate(clock.now(),
                    ttl);
            map.put(key, node);
            sum += number(value);
            policy.onInsert(node);
        }
        if (node.expiresAt < earlier) heap.add(node);
    }

    /**
     * Clear entries whose deadline has passed, at most `maxWork` of them. Returns
     * how many left.
     */
    public int sweep(int maxWork) {
        return expireDue(maxWork);
    }

    /**
     * The average of the values of the live entries; 0 when there are none. The
     * expired are cleared first, so none of them is counted.
     */
    public double getAverage() {
        expireDue(Integer.MAX_VALUE);
        return map.isEmpty() ? 0 : sum / map.size();
    }

    private double number(V value) {
        return ((Number) value).doubleValue();
    }

    private int expireDue(int maxWork) {
        long now = clock.now();
        int cleared = 0;
        while (cleared < maxWork) {
            Node<K, V> node = heap.pollDue(now);
            if (node == null) break;
            // the entry already left: the pair was stale
            if (map.get(node.key) != node) {
                continue;
            }
            // its deadline moved out: pair it again
            if (node.expiresAt > now) {
                if (node.expiresAt != NEVER) heap.add(node);
                continue;
            }
            map.remove(node.key);
            policy.onRemove(node);
            sum -= number(node.value);
            cleared++;
        }
        return cleared;
    }

    // ---- the rule ----

    /**
     * Change the rule on a live cache. The new rule is handed the entries coldest
     * first, so it inherits the old order.
     */
    public void setPolicy(EvictionPolicy<K, V> next) {
        List<Node<K, V>> order = new ArrayList<>();
        for (Node<K, V> node : policy.coldFirst()) order.add(node);
        policy = next;
        for (Node<K, V> node : order) policy.onInsert(node);
    }

    /**
     * A copy of the inside, for the invariant sheet. A test hook: it is not part of
     * what a caller uses.
     */
    public Audit<K> audit() {
        Audit<K> audit = new Audit<>();
        audit.capacity = capacity;
        audit.index.addAll(map.keySet());
        for (Node<K, V> node : policy.coldFirst()) audit.order.add(node.key);
        audit.now = clock.now();
        audit.heap = heap.earliest();
        for (Node<K, V> node : map.values()) {
            if (node.expiresAt != NEVER) {
                audit.deadlines.put(node.key, node.expiresAt);
            }
        }
        return audit;
    }
}
