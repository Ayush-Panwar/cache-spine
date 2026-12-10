//@file 1
package services;

import java.util.ArrayDeque;                          //@8
import java.util.ArrayList;
import java.util.Deque;                               //@8
import java.util.HashMap;
import java.util.HashSet;                             //@9
import java.util.Iterator;                            //@9
import java.util.LinkedHashMap;                       //@14
import java.util.LinkedHashSet;                       //@9
import java.util.List;
import java.util.Map;
import java.util.Set;                                 //@9
import java.util.concurrent.locks.ReentrantLock;      //@4
import java.util.function.BiFunction;                 //@4
import java.util.function.ToLongBiFunction;           //@10
import java.util.function.UnaryOperator;              //@12
import models.Audit;
import models.CacheStats;                             //@5
import models.Clock;                                  //@3
import models.ConflictException;                      //@14
import models.DependencyGraph;                        //@9
import models.ExpiryHeap;                             //@3
import models.Load;                                   //@7
import models.Node;
import models.NodeList;                               //@1-1
import models.RemovalCause;                           //@5
import models.RemovalEvent;                           //@5
import models.StoreWrite;                             //@8
import models.Write;                                  //@14
import models.WriteLayer;                             //@14
import repository.Journal;                            //@16
import repository.Store;                              //@8
import strategies.EvictionPolicy;                     //@2
import strategies.ExpiryPolicy;                       //@3
import strategies.LeastImpactPolicy;                  //@10
import strategies.Loader;                             //@7
import strategies.LruPolicy;                          //@2-2
import strategies.ParentGuardPolicy;                  //@10
import strategies.RemovalListener;                    //@5
import strategies.Weigher;                            //@6
import strategies.WritePolicy;                        //@8

/**
 * The cache: a map from each key to its node, and an order over the nodes that says
 * which one
 * leaves when there is no room.
 * The order belongs to the eviction rule, which is handed each node.                               //@2
 * One lock guards everything; code the caller supplied never runs while it is held.                //@4
 */
public class Cache<K, V> {
    public static final long NO_TTL = 0;                                       //@3
    private static final long NEVER = Long.MAX_VALUE;                          //@3
    // expired entries cleared by one write, at most    //@3
    private static final int PURGE = 16;    //@3

    private int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final NodeList<K, V> list = new NodeList<>();                      //@1-1
    private EvictionPolicy<K, V> policy;                                       //@2
    private final Clock clock;                                                 //@3
    private final long defaultTtl;                                             //@3
    private final ExpiryPolicy expiry;                                         //@3
    private final ExpiryHeap<K, V> heap = new ExpiryHeap<>();                  //@3
    private final ReentrantLock lock = new ReentrantLock();                    //@4
    private volatile Thread sweeper;                                           //@4
    private final CacheStats stats = new CacheStats();                         //@5
    private final RemovalListener<K, V> listener;                              //@5
    private final List<RemovalEvent<K, V>> events = new ArrayList<>();         //@5
    private final Weigher<K, V> weigher;                                       //@6
    private long weight;                                                       //@6
    private final Loader<K, V> loader;                                         //@7
    private final long negativeTtl;                                            //@7
    private final Map<K, Load<V>> loads = new HashMap<>();                     //@7
    private final Store<K, V> store;                                           //@8
    private final WritePolicy writePolicy;                                     //@8
    private final Deque<StoreWrite<K, V>> writes = new ArrayDeque<>();         //@8
    private final ReentrantLock flushLock = new ReentrantLock();               //@8
    private boolean flushDue;                                                  //@8
    private final DependencyGraph<K> graph = new DependencyGraph<>();          //@9
    private final boolean recompute;                                           //@9
    private final Set<K> stale = new LinkedHashSet<>();                        //@9
    private Thread recomputer;                                                 //@9
    private final ToLongBiFunction<K, V> cost;                                 //@10
    private final boolean skipParents;                                         //@10
    private final boolean leastImpact;                                         //@10
    private final List<UnaryOperator<EvictionPolicy<K, V>>> wrappers;          //@12
    private final boolean pinning;                                             //@12
    private long seq;                                                          //@14
    private Journal<K, V> journal;                                             //@16

    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());                                     //@2-2
        this(new CacheBuilder<K, V>().capacity(capacity));                     //@3
        //@1-1{
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
        //@}
    }

    //@2{
    public Cache(int capacity, EvictionPolicy<K, V> policy) {
        //@2-2{
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
        this.policy = policy;
        //@}
        this(new CacheBuilder<K, V>().capacity(capacity).policy(() -> policy));        //@3
    }
    //@}

    //@3{
    Cache(CacheBuilder<K, V> b) {
        if (b.capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = b.capacity;
        this.clock = b.clock;
        this.defaultTtl = b.defaultTtl;
        this.expiry = b.expiry;
        this.listener = b.listener;                                            //@5
        this.weigher = b.weigher;                                              //@6
        this.loader = b.loader;                                                //@7-7
        this.loader = b.loader != null || b.store == null ? b.loader    //@8
                : b.store::read;    //@8
        this.negativeTtl = b.negativeTtl;                                      //@7
        this.store = b.store;                                                  //@8
        this.writePolicy = b.writePolicy;                                      //@8
        this.recompute = b.recompute;                                          //@9
        this.cost = b.cost;                                                    //@10
        this.skipParents = b.skipParents;                                      //@10
        this.leastImpact = b.leastImpact;                                      //@10
        this.wrappers = new ArrayList<>(b.wrappers);                           //@12
        this.pinning = b.pinning;                                              //@12
        this.policy = b.policy.get();                                          //@3-9
        this.policy = wrap(b.policy.get());                                    //@10
        if (b.journalDir != null) recover(b);                                  //@16
        if (b.sweepEvery > 0) startSweeper(b.sweepEvery, PURGE);               //@4
    }
    //@}

    // ---- reading ----

    public V get(K key) {
        //@7{
        Load<V> load;
        //@}
        lock.lock();                                                           //@4
        try {                                                                  //@4
            Node<K, V> node = map.get(key);                                    //@1-2
            Node<K, V> node = find(key);                                       //@3
            if (node != null) {
                list.moveToFront(node);                                        //@1-1
                policy.onAccess(node);                                         //@2
                if (node.ttl > 0) {    //@3
                    node.expiresAt = expiry.afterRead(clock.now(), node.ttl,    //@3
                            node.expiresAt);    //@3
                }    //@3
                stats.hits++;                                                  //@5
                return node.value;
            }
            stats.misses++;                                                    //@5
            if (loader == null) return null;                                   //@7
            load = joinLoad(key);                                              //@7
        } finally {                                                            //@4
            lock.unlock();                                                     //@4
            afterUnlock();                                                     //@5
        }                                                                      //@4
        return null;                                                           //@1-6
        return finishLoad(key, load);                                          //@7
    }

    //@5{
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
            return node != null;                                               //@5-6
            return node != null && !node.absent;                               //@7
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
    //@}

    public int size() {
        lock.lock();                                                           //@4
        try {                                                                  //@4
            return map.size();
        } finally {                                                            //@4
            lock.unlock();                                                     //@4
        }                                                                      //@4
    }

    /** The keys, the one that would be evicted first at the front. */
    public List<K> keys() {
        lock.lock();                                                           //@4
        try {                                                                  //@4
            List<K> keys = new ArrayList<>();
            for (Node<K, V> node : list.coldFirst()) keys.add(node.key);       //@1-1
            for (Node<K, V> node : policy.coldFirst()) keys.add(node.key);     //@2
            return keys;
        } finally {                                                            //@4
            lock.unlock();                                                     //@4
        }                                                                      //@4
    }

    //@3{
    /**
     * The node for this key if it is live. An expired one leaves here, and counts
     * as absent.
     */
    private Node<K, V> find(K key) {
        Node<K, V> node = map.get(key);
        if (node == null || node.expiresAt > clock.now()) return node;
        map.remove(key);                                                       //@3-4
        policy.onRemove(node);                                                 //@3-4
        exit(node, RemovalCause.EXPIRED);                                      //@5
        return null;
    }
    //@}

    // ---- writing ----

    //@3{
    public void put(K key, V value) {
        put(key, value, defaultTtl);
    }
    //@}

    //@4{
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
            afterUnlock();                                                     //@5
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
            if (node != null) return node.value;                               //@4-6
            if (node != null && !node.absent) return node.value;               //@7
            write(fresh);
            return null;
        } finally {
            lock.unlock();
            afterUnlock();                                                     //@5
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
            if (node == null) return false;                                    //@4-6
            if (node == null || node.absent) return false;                     //@7
            return write(fresh);
        } finally {
            lock.unlock();
            afterUnlock();                                                     //@5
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
                afterUnlock();                                                 //@5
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
                afterUnlock();                                                 //@5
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
        if (value != null) node.weight = weigher.weigh(key, value);            //@6
        if (value != null) node.cost = cost.applyAsLong(key, value);           //@10
        node.dirty = store != null && value != null;                           //@8
        return node;
    }

    //@}
    public void put(K key, V value) {                                          //@1-2
    public void put(K key, V value, long ttl) {                                //@3-3
    /**                                                                        //@4
     * The one write path. Called under the lock. It first decides everything that    //@6
     * could refuse    //@6
     * the write, and only then changes anything: a refused write leaves the cache    //@6
     * as it was.    //@6
     * The one write path. Called under the lock.                              //@4-5
     */                                                                        //@4
    private boolean write(Node<K, V> fresh) {                                  //@4
        K key = fresh.key;                                                     //@4
        V value = fresh.value;                                                 //@4
        long ttl = fresh.ttl;                                                  //@4
        if (key == null || value == null) {    //@1-3
            throw new IllegalArgumentException("null key or value");    //@1-3
        }    //@1-3
        expireDue(PURGE);                                                      //@3
        Node<K, V> node = map.get(key);                                        //@1-2
        Node<K, V> node = find(key);                                           //@3
        //@1-5{
        if (node == null && map.size() == capacity) {
            Node<K, V> victim = list.last();                                   //@1-1
            list.unlink(victim);                                               //@1-1
            Node<K, V> victim = policy.coldFirst().iterator().next();          //@2-5
            policy.onRemove(victim);                                           //@2-4
            map.remove(victim.key);                                            //@1-4
            exit(victim, RemovalCause.EVICTED);                                //@5-5
        }
        //@}
        //@6{
        long need = node == null ? fresh.weight : fresh.weight - node.weight;
        List<Node<K, V>> victims = fresh.weight > capacity ? null
                : selectVictims(need, node);
        if (victims == null) {
            stats.rejected++;
            return false;
        }
        //@}
        //@12{
        if (node == null && !policy.admit(key, victims)) {
            stats.rejected++;
            return false;
        }
        //@}
        //@6{
        for (Node<K, V> victim : victims) {
            exit(victim, RemovalCause.EVICTED);                                //@6-8
            if (map.get(victim.key) == victim) exit(victim, RemovalCause.EVICTED);         //@9
        }
        //@}
        long earlier = node == null ? NEVER : node.expiresAt;                  //@3
        if (node != null) {
            tell(node, RemovalCause.REPLACED);                                 //@5
            node.value = value;
            list.moveToFront(node);                                            //@1-1
            policy.onAccess(node);                                             //@2
            node.ttl = ttl;                                                    //@3
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterUpdate(clock.now(), ttl,    //@3
                    node.expiresAt);    //@3
            weight += fresh.weight - node.weight;                              //@6
            node.weight = fresh.weight;                                        //@6
            node.absent = fresh.absent;                                        //@7
            node.dirty = node.dirty || fresh.dirty;                            //@8
            node.cost = fresh.cost;                                            //@10
            dependentsChanged(key);                                            //@9
        } else {
            node = new Node<>(key, value);                                     //@1-3
            node.ttl = ttl;                                                    //@3-3
            node = fresh;                                                      //@4
            node.expiresAt = ttl <= 0 ? NEVER : expiry.afterCreate(clock.now(),    //@3
                    ttl);    //@3
            map.put(key, node);
            list.addFirst(node);                                               //@1-1
            policy.onInsert(node);                                             //@2
            weight += node.weight;                                             //@6
            stats.inserts++;                                                   //@5
        }
        if (node.expiresAt < earlier) heap.add(node);                          //@3
        overtake(key);                                                         //@7
        if (fresh.dirty) writes.add(new StoreWrite<>(key, value, node));       //@8
        node.version = ++seq;                                                  //@14
        if (journal != null && !node.absent) {    //@16
            journal.set(key, value, node.expiresAt);    //@16
        }    //@16
        return true;                                                           //@4
    }

    //@6{
    /**
     * Decide: the entries that would have to leave to make this much room, coldest
     * first.
     * Null if no such set exists. It changes nothing.
     */
    private List<Node<K, V>> selectVictims(long need, Node<K, V> self) {
        long free = capacity - weight;
        if (need <= free) return List.of();
        List<Node<K, V>> victims = new ArrayList<>();
        Set<Node<K, V>> chosen = new HashSet<>();                              //@9
        for (Node<K, V> candidate : policy.coldFirst()) {
            if (candidate == self) continue;                                   //@6-9
            if (candidate == self || policy.protects(candidate)) continue;     //@10
            //@6-8{
            victims.add(candidate);
            free += candidate.weight;
            //@}
            //@9{
            List<Node<K, V>> family = family(candidate);
            if (family.contains(self)) continue;                               //@9-9
            if (family.contains(self) || family.stream()    //@10
                    .anyMatch(policy::protects)) {    //@10
                continue;    //@10
            }    //@10
            for (Node<K, V> member : family) {
                if (!chosen.add(member)) continue;
                victims.add(member);
                free += member.weight;
            }
            //@}
            if (need <= free) return victims;
        }
        return null;
    }
    //@}

    //@5{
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
        overtake(key);                                                         //@7
        if (store != null) writes.add(new StoreWrite<>(key, null, null));      //@8
        Node<K, V> node = find(key);
        if (node == null) return null;
        exit(node, RemovalCause.REMOVED);
        return node.value;
    }

    public void clear() {
        lock.lock();
        try {
            if (journal != null) journal.begin();                              //@16
            for (Load<V> load : loads.values()) load.overtaken = true;         //@7
            for (Node<K, V> node : new ArrayList<>(map.values())) {
                exit(node, RemovalCause.CLEARED);                              //@5-8
                if (map.get(node.key) == node) exit(node, RemovalCause.CLEARED);           //@9
            }
            if (journal != null) journal.end();                                //@16
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
    //@}

    //@8{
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
    //@}

    // ---- leaving ----                                                       //@5

    //@5{
    /**
     * The one way out. Every entry that leaves, for any cause, leaves through here
     * and is told once.
     */
    private void exit(Node<K, V> node, RemovalCause cause) {
        map.remove(node.key);
        policy.onRemove(node);
        weight -= node.weight;                                                 //@6
        overtake(node.key);                                                    //@7
        if (node.dirty) flushDue = true;                                       //@8
        tell(node, cause);
        if (journal != null && logged(cause)) journal.delete(node.key);        //@16
        //@9{
        for (K child : graph.remove(node.key)) {
            Node<K, V> dependent = map.get(child);
            if (dependent != null) exit(dependent, RemovalCause.DEPENDENCY);
        }
        //@}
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
        if (flushWanted()) flush();                                            //@8
        recompute();                                                           //@9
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
    //@}

    //@3{
    /**
     * Clear entries whose deadline has passed, at most `maxWork` of them. Returns
     * how many left.
     */
    public int sweep(int maxWork) {
        lock.lock();                                                           //@4
        try {                                                                  //@4
            return expireDue(maxWork);
        } finally {                                                            //@4
            lock.unlock();                                                     //@4
            afterUnlock();                                                     //@5
        }                                                                      //@4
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
            map.remove(node.key);                                              //@3-4
            policy.onRemove(node);                                             //@3-4
            exit(node, RemovalCause.EXPIRED);                                  //@5
            cleared++;
        }
        return cleared;
    }
    //@}

    //@4{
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
                    flushQuietly();                                            //@8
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
        flush();                                                               //@8
        //@16{
        lock.lock();
        try {
            if (journal != null) journal.close();
        } finally {
            lock.unlock();
        }
        //@}
    }
    //@}

    // ---- the rule ----                                                      //@2

    //@2{
    /**
     * Change the rule on a live cache. The new rule is handed the entries coldest
     * first, so it inherits the old order.
     */
    public void setPolicy(EvictionPolicy<K, V> next) {
        lock.lock();                                                           //@4
        try {                                                                  //@4
            List<Node<K, V>> order = new ArrayList<>();
            for (Node<K, V> node : policy.coldFirst()) order.add(node);
            policy = next;                                                     //@2-9
            policy = wrap(next);                                               //@10
            for (Node<K, V> node : order) policy.onInsert(node);
        } finally {                                                            //@4
            lock.unlock();                                                     //@4
        }                                                                      //@4
    }
    //@}

    //@10{
    /**
     * The rule as the cache uses it: the chosen rule inside the wrappers the
     * configuration asked for.
     */
    private EvictionPolicy<K, V> wrap(EvictionPolicy<K, V> rule) {
        if (leastImpact) rule = new LeastImpactPolicy<>(rule, this::impact);
        if (skipParents) rule = new ParentGuardPolicy<>(rule, graph);
        for (UnaryOperator<EvictionPolicy<K, V>> wrapper : wrappers) {    //@12
            rule = wrapper.apply(rule);    //@12
        }    //@12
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
    //@}

    //@12{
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
    //@}

    // ---- loading ----                                                       //@7

    //@7{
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
            flush();                                                           //@8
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
        // it came from the store: there is nothing to write back    //@8
        fresh.dirty = false;    //@8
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
    //@}

    // ---- the store behind ----                                              //@8

    //@8{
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
    //@}

    // ---- dependencies ----                                                  //@9

    //@9{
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
    //@}

    //@14{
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
            if (journal != null) journal.begin();                              //@16
            try {                                                              //@16
                long now = clock.now();
                for (Map.Entry<K, Write<V>> e : set.writes().entrySet()) {
                    K key = e.getKey();
                    Write<V> write = e.getValue();
                    Node<K, V> old = find(key);
                    before.put(key, old == null || old.absent ? Write.delete()    //@14-14
                            : new Write<>(old.value, old.expiresAt));    //@14-14
                    before.put(key, old == null || old.absent ? Write.delete()    //@15
                            : new Write<>(old.value, old.expiresAt, old.version));    //@15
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
                    // put back, not written anew    //@15
                    if (write.version != 0) {    //@15
                        map.get(key).version = write.version;    //@15
                    }    //@15
                    before.saw(key, map.get(key).version);
                }
            } finally {                                                        //@16
                if (journal != null) journal.end();                            //@16
            }                                                                  //@16
            return before;
        } finally {
            lock.unlock();
            afterUnlock();
        }
    }
    //@}

    //@16{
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
    //@}

    //@5{
    public CacheStats stats() {
        lock.lock();
        try {
            return stats.copy();
        } finally {
            lock.unlock();
        }
    }
    //@}

    /**
     * A copy of the inside, for the invariant sheet. A test hook: it is not part of
     * what a caller uses.
     */
    public Audit<K> audit() {
        lock.lock();                                                           //@4
        try {                                                                  //@4
            Audit<K> audit = new Audit<>();
            audit.capacity = capacity;
            audit.index.addAll(map.keySet());
            for (Node<K, V> node : list.coldFirst()) audit.order.add(node.key);            //@1-1
            for (Node<K, V> node : policy.coldFirst()) audit.order.add(node.key);          //@2
            //@3{
            audit.now = clock.now();
            audit.heap = heap.earliest();
            //@}
            //@5{
            audit.stats = stats.copy();
            audit.undelivered = events.size();
            //@}
            audit.weight = weight;                                             //@6
            audit.loading.addAll(loads.keySet());                              //@7
            audit.queued = writes.size();                                      //@8
            audit.parents = graph.edges();                                     //@9
            //@3{
            for (Node<K, V> node : map.values()) {
                if (node.expiresAt != NEVER) {
                    audit.deadlines.put(node.key, node.expiresAt);
                }
                audit.weights.put(node.key, node.weight);                      //@6
                if (node.dirty) audit.dirty.add(node.key);                     //@8
                if (node.pinned) audit.pinned.add(node.key);                   //@12
            }
            //@}
            return audit;
        } finally {                                                            //@4
            lock.unlock();                                                     //@4
        }                                                                      //@4
    }
}
