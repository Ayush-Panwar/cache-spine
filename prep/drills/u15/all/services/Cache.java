package services;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.BiFunction;
import java.util.function.ToLongBiFunction;
import java.util.function.UnaryOperator;
import models.Audit;
import models.CacheStats;
import models.Clock;
import models.ConflictException;
import models.DependencyGraph;
import models.ExpiryHeap;
import models.Grouped;
import models.Load;
import models.Node;
import models.RemovalCause;
import models.RemovalEvent;
import models.StoreWrite;
import models.Write;
import models.WriteLayer;
import repository.Journal;
import repository.Store;
import strategies.EvictionPolicy;
import strategies.ExpiryPolicy;
import strategies.LeastImpactPolicy;
import strategies.Loader;
import strategies.ParentGuardPolicy;
import strategies.RemovalListener;
import strategies.Weigher;
import strategies.WritePolicy;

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
    private final CacheStats stats = new CacheStats();
    private final RemovalListener<K, V> listener;
    private final List<RemovalEvent<K, V>> events = new ArrayList<>();
    private final Weigher<K, V> weigher;
    private long weight;
    private final Loader<K, V> loader;
    private final long negativeTtl;
    private final Map<K, Load<V>> loads = new HashMap<>();
    private final Store<K, V> store;
    private final WritePolicy writePolicy;
    private final Deque<StoreWrite<K, V>> writes = new ArrayDeque<>();
    private final ReentrantLock flushLock = new ReentrantLock();
    private boolean flushDue;
    private final DependencyGraph<K> graph = new DependencyGraph<>();
    private final boolean recompute;
    private final Set<K> stale = new LinkedHashSet<>();
    private Thread recomputer;
    private final ToLongBiFunction<K, V> cost;
    private final boolean skipParents;
    private final boolean leastImpact;
    private final List<UnaryOperator<EvictionPolicy<K, V>>> wrappers;
    private final boolean pinning;
    private long seq;
    private Journal<K, V> journal;
    // C37: each group, and the keys of it the map holds
    private final Map<Object, Set<K>> groups = new HashMap<>();
    // C12: each value, and the keys that hold it now
    private final Map<V, Set<K>> byValue = new HashMap<>();
    // C11: every key the map holds, by its text, in order
    private final TreeMap<String, K> sorted = new TreeMap<>();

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
        this.listener = b.listener;
        this.weigher = b.weigher;
        this.loader = b.loader != null || b.store == null ? b.loader
                : b.store::read;
        this.negativeTtl = b.negativeTtl;
        this.store = b.store;
        this.writePolicy = b.writePolicy;
        this.recompute = b.recompute;
        this.cost = b.cost;
        this.skipParents = b.skipParents;
        this.leastImpact = b.leastImpact;
        this.wrappers = new ArrayList<>(b.wrappers);
        this.pinning = b.pinning;
        this.policy = wrap(b.policy.get());
        if (b.journalDir != null) recover(b);
        if (b.sweepEvery > 0) startSweeper(b.sweepEvery, PURGE);
    }

    // ---- reading ----

    public V get(K key) {
        Load<V> load;
        lock.lock();
        try {
            Node<K, V> node = find(key);
            if (node != null) {
                policy.onAccess(node);
                if (node.ttl > 0) {
                    node.expiresAt = expiry.afterRead(clock.now(), node.ttl,
                            node.expiresAt);
                }
                stats.hits++;
                return node.value;
            }
            stats.misses++;
            if (loader == null) return null;
            load = joinLoad(key);
        } finally {
            lock.unlock();
            afterUnlock();
        }
        return finishLoad(key, load);
    }

    /** The value, if it is live, without counting as a use. */
    public V peek(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            return node == null ? null : node.value;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    public boolean containsKey(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            return node != null && !node.absent;
        } finally {
            lock.unlock();
            afterUnlock();
        }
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
        exit(node, RemovalCause.EXPIRED);
        return null;
    }

    /**
     * The live keys that start with `prefix`, in key order. A peek: it is not a
     * use, so it promotes nothing. O(log n + matches).
     */
    public List<K> scan(String prefix) {
        lock.lock();
        try {
            long now = clock.now();
            List<K> found = new ArrayList<>();
            for (Map.Entry<String, K> e : sorted.tailMap(prefix, true).entrySet()) {
                if (!e.getKey().startsWith(prefix)) break;
                Node<K, V> node = map.get(e.getValue());
                if (!node.absent && node.expiresAt > now) found.add(node.key);
            }
            return found;
        } finally {
            lock.unlock();
        }
    }

    /** C12: this key now holds this value. Called under the lock. */
    private void index(V value, K key) {
        if (value == null) return;
        byValue.computeIfAbsent(value, v -> new HashSet<>()).add(key);
    }

    /** C12: this key no longer holds this value. Called under the lock. */
    private void unindex(V value, K key) {
        Set<K> keys = value == null ? null : byValue.get(value);
        if (keys == null) return;
        keys.remove(key);
        if (keys.isEmpty()) byValue.remove(value);
    }


    /**
     * How many live keys hold this value. One lookup, after the entries that are
     * due have left through exit().
     */
    public int count(V value) {
        lock.lock();
        try {
            expireDue(Integer.MAX_VALUE);
            Set<K> keys = byValue.get(value);
            return keys == null ? 0 : keys.size();
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /** The live keys that hold this value, as a copy. */
    public Set<K> keysWith(V value) {
        lock.lock();
        try {
            expireDue(Integer.MAX_VALUE);
            Set<K> keys = byValue.get(value);
            return keys == null ? new HashSet<>() : new HashSet<>(keys);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /**
     * The value this key had at `tick`: the last write at or before it. Null
     * before the first write, and from the tick the entry stops being live. A peek.
     */
    public V getAsOf(K key, long tick) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            if (node == null || tick >= node.expiresAt) return null;
            Map.Entry<Long, V> at = node.history.floorEntry(tick);
            return at == null ? null : at.getValue();
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /**
     * The n-th live key in the rule's order; 1 is the one that would leave first.
     * Under FIFO that is the n-th received. Null if there are fewer. O(n).
     */
    public K nth(int n) {
        lock.lock();
        try {
            long now = clock.now();
            for (Node<K, V> node : policy.coldFirst()) {
                if (node.absent || node.expiresAt <= now) continue;
                if (--n == 0) return node.key;
            }
            return null;
        } finally {
            lock.unlock();
        }
    }


    /**
     * The `count` most recent live keys, the newest first. O(count) under LRU and
     * FIFO, which start at the hot end of their list.
     */
    public List<K> recent(int count) {
        lock.lock();
        try {
            long now = clock.now();
            List<K> found = new ArrayList<>();
            for (Node<K, V> node : policy.hotFirst()) {
                if (found.size() == count) break;
                if (!node.absent && node.expiresAt > now) found.add(node.key);
            }
            return found;
        } finally {
            lock.unlock();
        }
    }

    /** What a live key costs of the capacity; 0 if it has no live value. A peek. */
    public int weightOf(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            return node == null || node.absent ? 0 : node.weight;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /** C37: this key left its group. Called under the lock. */
    private void ungroup(Object group, K key) {
        Set<K> members = groups.get(group);
        if (members == null) return;
        members.remove(key);
        if (members.isEmpty()) groups.remove(group);
    }

    /** The live keys of one group, in the order they were first written. A peek. */
    public List<K> group(Object group) {
        lock.lock();
        try {
            long now = clock.now();
            List<K> found = new ArrayList<>();
            for (K key : groups.getOrDefault(group, Set.of())) {
                Node<K, V> node = map.get(key);
                if (!node.absent && node.expiresAt > now) found.add(key);
            }
            return found;
        } finally {
            lock.unlock();
        }
    }

    /**
     * Remove every entry of a group. Each one leaves through exit(), told as
     * REMOVED. Returns how many left.
     */
    public int removeGroup(Object group) {
        lock.lock();
        try {
            int removed = 0;
            for (K key : new ArrayList<>(groups.getOrDefault(group, Set.of()))) {
                if (erase(key) != null) removed++;
            }
            return removed;
        } finally {
            lock.unlock();
            afterUnlock();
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
            afterUnlock();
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
            if (node != null && !node.absent) return node.value;
            write(fresh);
            return null;
        } finally {
            lock.unlock();
            afterUnlock();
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
            if (node == null || node.absent) return false;
            return write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();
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
                afterUnlock();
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
                afterUnlock();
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
        if (value != null) node.weight = weigher.weigh(key, value);
        if (value != null) node.cost = cost.applyAsLong(key, value);
        node.dirty = store != null && value != null;
        return node;
    }

    /**
     * The one write path. Called under the lock. It first decides everything that
     * could refuse
     * the write, and only then changes anything: a refused write leaves the cache
     * as it was.
     */
    private boolean write(Node<K, V> fresh) {
        K key = fresh.key;
        V value = fresh.value;
        long ttl = fresh.ttl;
        expireDue(PURGE);
        Node<K, V> node = find(key);
        long need = node == null ? fresh.weight : fresh.weight - node.weight;
        List<Node<K, V>> victims = fresh.weight > capacity ? null
                : selectVictims(need, node);
        if (victims == null) {
            stats.rejected++;
            return false;
        }
        if (node == null && !policy.admit(key, victims)) {
            stats.rejected++;
            return false;
        }
        for (Node<K, V> victim : victims) {
            if (map.get(victim.key) == victim) exit(victim, RemovalCause.EVICTED);
        }
        long earlier = node == null ? NEVER : node.expiresAt;
        if (node != null) {
            tell(node, RemovalCause.REPLACED);
            unindex(node.value, key);
            node.value = value;
            policy.onAccess(node);
            node.ttl = ttl;
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterUpdate(clock.now(), ttl,
                    node.expiresAt);
            weight += fresh.weight - node.weight;
            node.weight = fresh.weight;
            node.absent = fresh.absent;
            node.dirty = node.dirty || fresh.dirty;
            node.cost = fresh.cost;
            dependentsChanged(key);
        } else {
            node = fresh;
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterCreate(clock.now(),
                    ttl);
            map.put(key, node);
            if (key instanceof Grouped g) {
                groups.computeIfAbsent(g.group(), x -> new LinkedHashSet<>())
                        .add(key);
            }
            sorted.put(String.valueOf(key), key);
            policy.onInsert(node);
            weight += node.weight;
            stats.inserts++;
        }
        index(value, key);
        if (node.expiresAt < earlier) heap.add(node);
        overtake(key);
        if (fresh.dirty) writes.add(new StoreWrite<>(key, value, node));
        node.version = ++seq;
        node.history.put(clock.now(), value);
        if (journal != null && !node.absent) {
            journal.set(key, value, node.expiresAt);
        }
        return true;
    }

    /**
     * Decide: the entries that would have to leave to make this much room, coldest
     * first.
     * Null if no such set exists. It changes nothing.
     */
    private List<Node<K, V>> selectVictims(long need, Node<K, V> self) {
        long free = capacity - weight;
        if (need <= free) return List.of();
        List<Node<K, V>> victims = new ArrayList<>();
        Set<Node<K, V>> chosen = new HashSet<>();
        for (Node<K, V> candidate : policy.coldFirst()) {
            if (candidate == self || policy.protects(candidate)) continue;
            List<Node<K, V>> family = family(candidate);
            if (family.contains(self) || family.stream()
                    .anyMatch(policy::protects)) {
                continue;
            }
            for (Node<K, V> member : family) {
                if (!chosen.add(member)) continue;
                victims.add(member);
                free += member.weight;
            }
            if (need <= free) return victims;
        }
        return null;
    }

    public V remove(K key) {
        lock.lock();
        try {
            return erase(key);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /**
     * An explicit delete, under the lock: the entry leaves and the old value is
     * returned.
     */
    private V erase(K key) {
        overtake(key);
        if (store != null) writes.add(new StoreWrite<>(key, null, null));
        Node<K, V> node = find(key);
        if (node == null) return null;
        exit(node, RemovalCause.REMOVED);
        return node.value;
    }

    public void clear() {
        lock.lock();
        try {
            if (journal != null) journal.begin();
            for (Load<V> load : loads.values()) load.overtaken = true;
            for (Node<K, V> node : new ArrayList<>(map.values())) {
                if (map.get(node.key) == node) exit(node, RemovalCause.CLEARED);
            }
            if (journal != null) journal.end();
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /**
     * Drop the entry from the cache only. The store keeps its row, and the next get
     * reads it again.
     */
    public void invalidate(K key) {
        lock.lock();
        try {
            overtake(key);
            Node<K, V> node = find(key);
            if (node != null) exit(node, RemovalCause.INVALIDATED);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    public void invalidateAll() {
        lock.lock();
        try {
            for (Load<V> load : loads.values()) load.overtaken = true;
            for (Node<K, V> node : new ArrayList<>(map.values())) {
                if (map.get(node.key) == node) exit(node, RemovalCause.INVALIDATED);
            }
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    // ---- leaving ----

    /**
     * The one way out. Every entry that leaves, for any cause, leaves through here
     * and is told once.
     */
    private void exit(Node<K, V> node, RemovalCause cause) {
        map.remove(node.key);
        if (node.key instanceof Grouped g) ungroup(g.group(), node.key);
        unindex(node.value, node.key);
        sorted.remove(String.valueOf(node.key));
        policy.onRemove(node);
        weight -= node.weight;
        overtake(node.key);
        if (node.dirty) flushDue = true;
        tell(node, cause);
        if (journal != null && logged(cause)) journal.delete(node.key);
        for (K child : graph.remove(node.key)) {
            Node<K, V> dependent = map.get(child);
            if (dependent != null) exit(dependent, RemovalCause.DEPENDENCY);
        }
    }

    /**
     * Count it, and queue the event. The listener hears it after the lock is
     * released.
     */
    private void tell(Node<K, V> node, RemovalCause cause) {
        stats.exit(cause);
        if (listener != null) events.add(new RemovalEvent<>(node, cause));
    }

    /**
     * Everything that must not run under the lock runs here, straight after it is
     * released.
     */
    private void afterUnlock() {
        if (lock.isHeldByCurrentThread()) return;
        deliver();
        if (flushWanted()) flush();
        recompute();
    }

    private void deliver() {
        if (listener == null) return;
        List<RemovalEvent<K, V>> batch;
        lock.lock();
        try {
            if (events.isEmpty()) return;
            batch = new ArrayList<>(events);
            events.clear();
        } finally {
            lock.unlock();
        }
        int failed = 0;
        for (RemovalEvent<K, V> event : batch) {
            try {
                listener.onRemoval(event);
            } catch (RuntimeException thrown) {
                failed++;
            }
        }
        if (failed == 0) return;
        lock.lock();
        try {
            stats.listenerFailures += failed;
        } finally {
            lock.unlock();
        }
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
            afterUnlock();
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
            exit(node, RemovalCause.EXPIRED);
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
                    flushQuietly();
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
        flush();
        lock.lock();
        try {
            if (journal != null) journal.close();
        } finally {
            lock.unlock();
        }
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
            policy = wrap(next);
            for (Node<K, V> node : order) policy.onInsert(node);
        } finally {
            lock.unlock();
        }
    }

    /**
     * The rule as the cache uses it: the chosen rule inside the wrappers the
     * configuration asked for.
     */
    private EvictionPolicy<K, V> wrap(EvictionPolicy<K, V> rule) {
        if (leastImpact) rule = new LeastImpactPolicy<>(rule, this::impact);
        if (skipParents) rule = new ParentGuardPolicy<>(rule, graph);
        for (UnaryOperator<EvictionPolicy<K, V>> wrapper : wrappers) {
            rule = wrapper.apply(rule);
        }
        return rule;
    }

    /**
     * What it would cost to lose this entry: its own cost to compute again, and
     * that of everything computed from it.
     */
    private long impact(Node<K, V> node) {
        long total = node.cost;
        for (K key : graph.order(node.key)) {
            Node<K, V> dependent = map.get(key);
            if (dependent != null) total += dependent.cost;
        }
        return total;
    }

    /** Protect a live entry from eviction. It can still expire or be removed. */
    public boolean pin(K key) {
        return setPinned(key, true);
    }

    public boolean unpin(K key) {
        return setPinned(key, false);
    }

    private boolean setPinned(K key, boolean pinned) {
        if (!pinning) {
            throw new IllegalStateException("this cache was built without pinning");
        }
        lock.lock();
        try {
            Node<K, V> node = find(key);
            if (node == null) return false;
            node.pinned = pinned;
            return true;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    // ---- loading ----

    /**
     * One load per key at a time. Called under the lock, in the same hold that saw
     * the miss.
     */
    private Load<V> joinLoad(K key) {
        Load<V> load = loads.get(key);
        if (load == null || load.overtaken) {
            load = new Load<>();
            loads.put(key, load);
        }
        return load;
    }

    /**
     * The key was written or removed: a load of it that is still running must not
     * store what it finds.
     */
    private void overtake(K key) {
        Load<V> load = loads.get(key);
        if (load != null) load.overtaken = true;
    }

    /**
     * Outside the lock. The thread that started the load runs the loader; every
     * other thread waits for its answer.
     */
    private V finishLoad(K key, Load<V> load) {
        if (load.leader != Thread.currentThread()) return load.await();
        if (load.running) {
            throw new IllegalStateException("the loader for " + key
                    + " asked the cache for " + key);
        }
        load.running = true;
        V value;
        try {
            flush();
            value = loader.load(key);
        } catch (Exception failure) {
            lock.lock();
            try {
                loads.remove(key, load);
                stats.loadFailures++;
            } finally {
                lock.unlock();
            }
            load.fail(failure);
            throw new IllegalStateException("load failed: " + key, failure);
        }
        Node<K, V> fresh = newNode(key, value, value == null ? negativeTtl
                : defaultTtl);
        fresh.absent = value == null;
        // it came from the store: there is nothing to write back
        fresh.dirty = false;
        lock.lock();
        try {
            loads.remove(key, load);
            stats.loads++;
            if (load.overtaken) {
                Node<K, V> newer = find(key);
                if (newer != null) value = newer.value;
            } else if (value != null || negativeTtl > 0) {
                write(fresh);
            }
        } finally {
            lock.unlock();
            afterUnlock();
        }
        load.complete(value);
        return value;
    }

    // ---- the store behind ----

    private boolean flushWanted() {
        if (store == null) return false;
        lock.lock();
        try {
            return !writes.isEmpty() && (flushDue
                    || writePolicy.flushNow(writes.size()));
        } finally {
            lock.unlock();
        }
    }

    /**
     * Empty the write queue into the store, in the order the cache made the writes.
     * One flusher at
     * a time, so the store sees that order. The cache's lock is taken only to look
     * at the queue,
     * never across a call to the store. A write the store refuses takes its entry
     * out of the cache.
     */
    public void flush() {
        if (store == null) return;
        flushLock.lock();
        try {
            while (true) {
                StoreWrite<K, V> next;
                lock.lock();
                try {
                    next = writes.peek();
                    if (next == null) flushDue = false;
                } finally {
                    lock.unlock();
                }
                if (next == null) return;
                Exception failure = null;
                try {
                    if (next.value == null) {
                        store.delete(next.key);
                    } else {
                        store.write(next.key, next.value);
                    }
                } catch (Exception thrown) {
                    failure = thrown;
                }
                lock.lock();
                try {
                    writes.poll();
                    Node<K, V> node = next.node;
                    boolean current = node != null && map.get(next.key) == node
                            && node.value == next.value;
                    if (current) node.dirty = false;
                    if (failure != null) stats.storeFailures++;
                    if (failure != null && current) {
                        exit(node, RemovalCause.INVALIDATED);
                    }
                } finally {
                    lock.unlock();
                }
                if (failure != null) {
                    deliver();
                    throw new IllegalStateException("the store refused " + next.key,
                            failure);
                }
            }
        } finally {
            flushLock.unlock();
        }
    }

    private void flushQuietly() {
        try {
            flush();
        } catch (IllegalStateException counted) {
            // already counted in the statistics; the background thread carries on
        }
    }

    // ---- dependencies ----

    /**
     * `child` is computed from `parent`. Both must be live. Refused, with nothing
     * changed, if it would close a cycle.
     */
    public void addDependency(K child, K parent) {
        lock.lock();
        try {
            if (find(child) == null || find(parent) == null) {
                throw new IllegalStateException("both entries must be in the "
                        + "cache");
            }
            graph.add(child, parent);
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /** The node, then every live entry computed from it. */
    private List<Node<K, V>> family(Node<K, V> node) {
        List<Node<K, V>> family = new ArrayList<>();
        family.add(node);
        for (K key : graph.order(node.key)) {
            Node<K, V> dependent = map.get(key);
            if (dependent != null) family.add(dependent);
        }
        return family;
    }

    /**
     * A value changed, so everything computed from it is wrong: drop those entries,
     * or queue them to be computed again.
     */
    private void dependentsChanged(K key) {
        List<K> order = graph.order(key);
        if (order.isEmpty()) return;
        if (recompute && loader != null) {
            stale.addAll(order);
            return;
        }
        for (K dependent : order) {
            Node<K, V> node = map.get(dependent);
            if (node != null) exit(node, RemovalCause.DEPENDENCY);
        }
    }

    /**
     * Outside the lock: load the stale entries again, each one after everything it
     * depends on.
     * One thread does this at a time and takes one key at a time, so an entry made
     * stale again
     * while this runs is still computed only once more.
     */
    private void recompute() {
        lock.lock();
        try {
            if (stale.isEmpty() || recomputer != null) return;
            recomputer = Thread.currentThread();
        } finally {
            lock.unlock();
        }
        while (true) {
            K key;
            Load<V> load = null;
            lock.lock();
            try {
                Iterator<K> first = stale.iterator();
                if (!first.hasNext()) {
                    recomputer = null;
                    return;
                }
                key = first.next();
                first.remove();
                if (find(key) != null) load = joinLoad(key);
            } finally {
                lock.unlock();
            }
            if (load == null) continue;
            try {
                finishLoad(key, load);
            } catch (IllegalStateException failed) {
                invalidate(key);
            }
        }
    }

    // ---- write-sets ----

    public Clock clock() {
        return clock;
    }

    /**
     * The number of the write that made this key's value; 0 if the key has no live
     * value.
     */
    public long version(K key) {
        lock.lock();
        try {
            Node<K, V> node = find(key);
            return node == null || node.absent ? 0 : node.version;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    /**
     * Apply a whole write-set, or none of it, under the one lock. First every key
     * the set saw is
     * checked against its version now; one difference refuses the set with nothing
     * changed.
     * Returns what it overwrote, as a write-set: applying that one takes this one
     * back.
     */
    public WriteLayer<K, V> applyAll(WriteLayer<K, V> set) {
        Map<K, Node<K, V>> fresh = new LinkedHashMap<>();
        for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
            if (!e.getValue().isDelete()) {
                fresh.put(e.getKey(), newNode(e.getKey(), e.getValue().value,
                        NO_TTL));
            }
        }
        WriteLayer<K, V> before = new WriteLayer<>();
        lock.lock();
        try {
            for (Map.Entry<K, Long> saw : set.seen().entrySet()) {
                Node<K, V> node = find(saw.getKey());
                long current = node == null || node.absent ? 0 : node.version;
                if (current != saw.getValue()) {
                    throw new ConflictException(saw.getKey());
                }
            }
            if (journal != null) journal.begin();
            try {
                long now = clock.now();
                for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
                    K key = e.getKey();
                    Write<V> write = e.getValue();
                    Node<K, V> old = find(key);
                    before.put(key, old == null || old.absent ? Write.delete()
                            : new Write<>(old.value, old.expiresAt, old.version));
                    if (write.isDelete() || write.expiresAt <= now) {
                        erase(key);
                        before.saw(key, 0);
                        continue;
                    }
                    Node<K, V> node = fresh.get(key);
                    node.ttl = write.expiresAt == NEVER ? NO_TTL
                            : write.expiresAt - now;
                    if (!write(node)) {
                        throw new IllegalStateException("no room for " + key
                                + ": a bounded cache refused part of a write-set");
                    }
                    // put back, not written anew
                    if (write.version != 0) {
                        map.get(key).version = write.version;
                    }
                    before.saw(key, map.get(key).version);
                }
            } finally {
                if (journal != null) journal.end();
            }
            return before;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }

    // ---- surviving a restart ----

    private static boolean logged(RemovalCause cause) {
        return cause == RemovalCause.REMOVED || cause == RemovalCause.CLEARED
                || cause == RemovalCause.DEPENDENCY;
    }

    /**
     * Before the cache is handed to anyone: rebuild it from the snapshot and the
     * log. Nothing is logged while it replays.
     */
    private void recover(CacheBuilder<K, V> b) {
        Journal<K, V> opened = new Journal<>(b.journalDir, b.keyCodec,
                b.valueCodec);
        lock.lock();
        try {
            long now = clock.now();
            for (Map.Entry<K, Write<V>> change : opened.replay()) {
                Write<V> write = change.getValue();
                if (write.isDelete() || write.expiresAt <= now) {
                    erase(change.getKey());
                    continue;
                }
                Node<K, V> fresh = newNode(change.getKey(), write.value,
                        write.expiresAt == NEVER ? NO_TTL : write.expiresAt - now);
                fresh.dirty = false;
                write(fresh);
            }
            events.clear();
            writes.clear();
            journal = opened;
        } finally {
            lock.unlock();
        }
    }

    /**
     * SAVE: write every live entry as a snapshot and start a new, empty log. Done
     * under the lock,
     * so no write can fall between the snapshot and the log that follows it.
     */
    public void save() {
        lock.lock();
        try {
            if (journal == null) {
                throw new IllegalStateException("this cache was built without a "
                        + "journal");
            }
            long now = clock.now();
            List<Map.Entry<K, Write<V>>> live = new ArrayList<>();
            for (Node<K, V> node : map.values()) {
                if (!node.absent && node.expiresAt > now) {
                    live.add(Map.entry(node.key, new Write<>(node.value,
                            node.expiresAt)));
                }
            }
            journal.snapshot(live);
        } finally {
            lock.unlock();
        }
    }

    public CacheStats stats() {
        lock.lock();
        try {
            return stats.copy();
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
            audit.stats = stats.copy();
            audit.undelivered = events.size();
            audit.weight = weight;
            audit.loading.addAll(loads.keySet());
            audit.queued = writes.size();
            audit.parents = graph.edges();
            for (Node<K, V> node : map.values()) {
                if (node.expiresAt != NEVER) {
                    audit.deadlines.put(node.key, node.expiresAt);
                }
                audit.weights.put(node.key, node.weight);
                if (node.dirty) audit.dirty.add(node.key);
                if (node.pinned) audit.pinned.add(node.key);
            }
            return audit;
        } finally {
            lock.unlock();
        }
    }
}
