package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.BiFunction;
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
 * One lock guards everything; code the caller supplied never runs while it is held.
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
    private final ReentrantLock lock = new ReentrantLock();
    private volatile Thread sweeper;
    // getRandom: every held key in a list, and where in that list each key sits
    private final List<K> pool = new ArrayList<>();
    private final Map<K, Integer> slot = new HashMap<>();
    private final Random random = new Random();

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
        if (b.sweepEvery > 0) startSweeper(b.sweepEvery, PURGE);
    }

    // ---- reading ----

    public V get(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            if (node != null) {
                policy.onAccess(node);
                if (node.ttl > 0) {
                    node.expiresAt = expiry.afterRead(clock.now(), node.ttl,
                            node.expiresAt);
                }
                return node.value;
            }
        } finally {
            lock.unlock();
        }
        return null;
    }

    public int size() {
        lock.lock();
        try {
            return map.size();
        } finally {
            lock.unlock();
        }
    }

    /** The keys, the one that would be evicted first at the front. */
    public List<K> keys() {
        lock.lock();
        try {
            List<K> keys = new ArrayList<>();
            for (Node<K, V> node : policy.coldFirst()) keys.add(node.key);
            return keys;
        } finally {
            lock.unlock();
        }
    }

    /**
     * The node for this key if it is live. An expired one leaves here, and counts
     * as absent.
     */
    private Node<K, V> find(K key) {
        Node<K, V> node = map.get(key);
        if (node == null || node.expiresAt > clock.now()) return node;
        map.remove(key);
        unpool(key);
        policy.onRemove(node);
        return null;
    }

    /**
     * A key that is held and live now, any of them; null when there is none. O(1):
     * one random index into the list. An expired key that is still held leaves
     * through find, and the draw is made again.
     */
    public K getRandom() {
        lock.lock();
        try {
            while (!pool.isEmpty()) {
                K key = pool.get(random.nextInt(pool.size()));
                if (find(key) != null) return key;
            }
            return null;
        } finally {
            lock.unlock();
        }
    }

    /**
     * Take a key out of the list in O(1): the last key moves into its place.
     * Called under the lock, at each of the three places an entry leaves.
     */
    private void unpool(K key) {
        int at = slot.remove(key);
        K last = pool.remove(pool.size() - 1);
        if (at < pool.size()) {
            pool.set(at, last);
            slot.put(last, at);
        }
    }

    // ---- writing ----

    public void put(K key, V value) {
        put(key, value, defaultTtl);
    }

    /**
     * Store a value that stops being live `ttl` ticks from now; NO_TTL means it
     * never expires.
     */
    public void put(K key, V value, long ttl) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> fresh = newNode(key, value, ttl);
        lock.lock();
        try {
            write(fresh);
        } finally {
            lock.unlock();
        }
    }

    /**
     * Store only if the key has no live value. Returns the value already there, or
     * null if this one went in.
     */
    public V putIfAbsent(K key, V value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> fresh = newNode(key, value, defaultTtl);
        lock.lock();
        try {
            Node<K, V> node = find(key);
            if (node != null) return node.value;
            write(fresh);
            return null;
        } finally {
            lock.unlock();
        }
    }

    /** Store only if the key has a live value. */
    public boolean replace(K key, V value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> fresh = newNode(key, value, defaultTtl);
        lock.lock();
        try {
            Node<K, V> node = find(key);
            if (node == null) return false;
            return write(fresh);
        } finally {
            lock.unlock();
        }
    }

    /**
     * Replace the value by a function of the value. The function is the caller's
     * code, so it runs
     * outside the lock: read, compute, then store only if nobody wrote in between;
     * otherwise again.
     */
    public V compute(K key, BiFunction<? super K, ? super V,
            ? extends V> function) {
        while (true) {
            V seen;
            lock.lock();
            try {
                Node<K, V> node = find(key);
                seen = node == null ? null : node.value;
            } finally {
                lock.unlock();
            }
            V next = function.apply(key, seen);
            if (next == null) {
                throw new IllegalArgumentException("null key or value");
            }
            Node<K, V> fresh = newNode(key, next, defaultTtl);
            lock.lock();
            try {
                Node<K, V> node = find(key);
                if ((node == null ? null : node.value) != seen) continue;
                write(fresh);
                return next;
            } finally {
                lock.unlock();
            }
        }
    }

    /**
     * A node that is not in the cache yet. Whatever calls the caller's code to fill
     * it in runs here, before the lock.
     */
    private Node<K, V> newNode(K key, V value, long ttl) {
        Node<K, V> node = new Node<>(key, value);
        node.ttl = ttl;
        return node;
    }

    /**
     * The one write path. Called under the lock.
     */
    private boolean write(Node<K, V> fresh) {
        K key = fresh.key;
        V value = fresh.value;
        long ttl = fresh.ttl;
        expireDue(PURGE);
        Node<K, V> node = find(key);
        if (node == null && map.size() == capacity) {
            Node<K, V> victim = policy.coldFirst().iterator().next();
            policy.onRemove(victim);
            map.remove(victim.key);
            unpool(victim.key);
        }
        long earlier = node == null ? NEVER : node.expiresAt;
        if (node != null) {
            node.value = value;
            policy.onAccess(node);
            node.ttl = ttl;
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterUpdate(clock.now(), ttl,
                    node.expiresAt);
        } else {
            node = fresh;
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterCreate(clock.now(),
                    ttl);
            map.put(key, node);
            slot.put(key, pool.size());
            pool.add(key);
            policy.onInsert(node);
        }
        if (node.expiresAt < earlier) heap.add(node);
        return true;
    }

    /**
     * Clear entries whose deadline has passed, at most `maxWork` of them. Returns
     * how many left.
     */
    public int sweep(int maxWork) {
        lock.lock();
        try {
            return expireDue(maxWork);
        } finally {
            lock.unlock();
        }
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
            unpool(node.key);
            policy.onRemove(node);
            cleared++;
        }
        return cleared;
    }

    /**
     * A background thread that clears the expired. It calls the same sweep a caller
     * could, on this cache.
     */
    public void startSweeper(long periodMillis, int maxWork) {
        Thread thread = new Thread(() -> {
            try {
                while (!Thread.currentThread().isInterrupted()) {
                    Thread.sleep(periodMillis);
                    sweep(maxWork);
                }
            } catch (InterruptedException stop) {
                Thread.currentThread().interrupt();
            }
        }, "cache-sweeper");
        thread.setDaemon(true);
        sweeper = thread;
        thread.start();
    }

    public void close() {
        Thread running = sweeper;
        if (running != null) running.interrupt();
    }

    // ---- the rule ----

    /**
     * Change the rule on a live cache. The new rule is handed the entries coldest
     * first, so it inherits the old order.
     */
    public void setPolicy(EvictionPolicy<K, V> next) {
        lock.lock();
        try {
            List<Node<K, V>> order = new ArrayList<>();
            for (Node<K, V> node : policy.coldFirst()) order.add(node);
            policy = next;
            for (Node<K, V> node : order) policy.onInsert(node);
        } finally {
            lock.unlock();
        }
    }

    /**
     * A copy of the inside, for the invariant sheet. A test hook: it is not part of
     * what a caller uses.
     */
    public Audit<K> audit() {
        lock.lock();
        try {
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
        } finally {
            lock.unlock();
        }
    }
}
