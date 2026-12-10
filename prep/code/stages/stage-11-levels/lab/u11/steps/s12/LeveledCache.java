package lab.u11.steps.s12;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.IntFunction;
import lab.u11.steps.s2.LevelSpec;
import models.Clock;
import models.DependencyGraph;
import models.RemovalCause;
import models.RemovalEvent;
import services.Cache;
import services.CacheBuilder;
import strategies.RemovalListener;

/**
 * Step 12. One dependency graph, kept here, above the levels: an entry keeps its
 * edges when it changes level, and what was computed from an entry that changes
 * or leaves is taken out of whichever level holds it.
 */
public final class LeveledCache<K, V> {
    private final ReentrantLock lock = new ReentrantLock();
    private final List<Cache<K, V>> levels = new ArrayList<>();
    private final int maxLevels;
    private final IntFunction<LevelSpec> specs;
    private final Clock clock;
    private final RemovalListener<K, V> listener;
    private final List<RemovalEvent<K, V>> events = new ArrayList<>();
    private final DependencyGraph<K> graph = new DependencyGraph<>();
    // an entry is being carried between levels: that is not an exit
    private boolean moving;
    private RemovalEvent<K, V> carried;

    /** `listener` may be null. */
    public LeveledCache(int maxLevels, IntFunction<LevelSpec> specs, Clock clock,
            RemovalListener<K, V> listener) {
        this.maxLevels = maxLevels;
        this.specs = specs;
        this.clock = clock;
        this.listener = listener;
        addLevel();
    }

    private void addLevel() {
        int index = levels.size();
        LevelSpec spec = specs.apply(index);
        levels.add(new CacheBuilder<K, V>()
                .capacity(spec.capacity)
                .policy(spec.policy)
                .clock(clock)
                .listener(event -> left(index, event))
                .build());
    }

    /** Top level first. A value found lower down moves to L1. */
    public V get(K key) {
        lock.lock();
        try {
            for (int i = 0; i < levels.size(); i++) {
                V value = levels.get(i).get(key);
                if (value == null) continue;
                if (i > 0) store(0, take(key, i));
                return value;
            }
            return null;
        } finally {
            lock.unlock();
            deliver();
        }
    }

    public void put(K key, V value) {
        put(key, value, Cache.NO_TTL);
    }

    /**
     * A write goes to L1. If a lower level held the key, that copy leaves first:
     * one key, one level.
     */
    public void put(K key, V value, long ttl) {
        lock.lock();
        try {
            boolean heldBelow = false;
            for (int i = 1; i < levels.size(); i++) {
                if (!levels.get(i).containsKey(key)) continue;
                take(key, i);
                heldBelow = true;
            }
            levels.get(0).put(key, value, ttl);
            if (heldBelow) dropDependents(key);
        } finally {
            lock.unlock();
            deliver();
        }
    }

    /** Delete from every level. */
    public V remove(K key) {
        lock.lock();
        try {
            V found = null;
            for (Cache<K, V> level : levels) {
                V value = level.remove(key);
                if (value != null) found = value;
            }
            return found;
        } finally {
            lock.unlock();
            deliver();
        }
    }

    /**
     * `child` is computed from `parent`. Both must be in some level. A cycle is
     * refused.
     */
    public void addDependency(K child, K parent) {
        lock.lock();
        try {
            if (levelOf(child) < 0 || levelOf(parent) < 0) {
                throw new IllegalStateException("both entries must be in the "
                        + "cache");
            }
            graph.add(child, parent);
        } finally {
            lock.unlock();
            deliver();
        }
    }

    private int levelOf(K key) {
        for (int i = 0; i < levels.size(); i++) {
            if (levels.get(i).containsKey(key)) return i;
        }
        return -1;
    }

    /**
     * Take an entry out of a level without it counting as an exit. Its deadline
     * comes with it.
     */
    private RemovalEvent<K, V> take(K key, int level) {
        moving = true;
        carried = null;
        try {
            levels.get(level).remove(key);
        } finally {
            moving = false;
        }
        return carried;
    }

    /**
     * Put a carried entry into a level, with the time it has left. One already past
     * its deadline goes no further: that is an exit.
     */
    private void store(int level, RemovalEvent<K, V> entry) {
        long ttl = Cache.NO_TTL;
        if (entry.expiresAt != Long.MAX_VALUE) {
            ttl = entry.expiresAt - clock.now();
            if (ttl <= 0) {
                exited(entry);
                return;
            }
        }
        levels.get(level).put(entry.key, entry.value, ttl);
    }

    /**
     * A level's own listener. Called after that level's lock is released, and still
     * inside this cache's lock.
     */
    private void left(int index, RemovalEvent<K, V> event) {
        if (moving) {
            carried = event;
            return;
        }
        if (event.cause == RemovalCause.EVICTED) {
            if (index + 1 == levels.size() && levels.size() < maxLevels) addLevel();
            if (index + 1 < levels.size()) {
                store(index + 1, event);
                return;
            }
        }
        exited(event);
    }

    /**
     * A real exit, or an old value replaced: queue it for the outside, and drop
     * what was computed from it.
     */
    private void exited(RemovalEvent<K, V> event) {
        if (listener != null) events.add(event);
        dropDependents(event.key);
        if (event.cause != RemovalCause.REPLACED) graph.remove(event.key);
    }

    /**
     * Everything computed from this key leaves, from whichever level holds it, and
     * the outside is told why.
     */
    private void dropDependents(K key) {
        for (K dependent : graph.order(key)) {
            int level = levelOf(dependent);
            graph.remove(dependent);
            if (level < 0) continue;
            RemovalEvent<K, V> gone = take(dependent, level);
            if (listener != null) {
                events.add(new RemovalEvent<>(gone.key, gone.value,
                        RemovalCause.DEPENDENCY, gone.expiresAt));
            }
        }
    }

    /**
     * The outside listener hears only real exits, and hears them after this cache's
     * lock is released.
     */
    private void deliver() {
        if (listener == null || lock.isHeldByCurrentThread()) return;
        List<RemovalEvent<K, V>> batch;
        lock.lock();
        try {
            batch = new ArrayList<>(events);
            events.clear();
        } finally {
            lock.unlock();
        }
        for (RemovalEvent<K, V> event : batch) listener.onRemoval(event);
    }

    public int levels() {
        lock.lock();
        try {
            return levels.size();
        } finally {
            lock.unlock();
        }
    }

    public List<K> keys(int level) {
        lock.lock();
        try {
            return levels.get(level).keys();
        } finally {
            lock.unlock();
        }
    }
}
