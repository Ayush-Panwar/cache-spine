package lab.u11.steps.s7;

import java.util.ArrayList;
import java.util.List;
import java.util.function.IntFunction;
import lab.u11.steps.s2.LevelSpec;
import models.RemovalCause;
import models.RemovalEvent;
import services.Cache;
import services.CacheBuilder;
import strategies.RemovalListener;

/**
 * Step 7. A move between levels is marked while it happens, so the level's
 * report of it is kept here and not passed on: a move is not an exit.
 */
public final class LeveledCache<K, V> {
    private final List<Cache<K, V>> levels = new ArrayList<>();
    private final int maxLevels;
    private final IntFunction<LevelSpec> specs;
    private final RemovalListener<K, V> listener;
    // an entry is being carried between levels: that is not an exit
    private boolean moving;
    private RemovalEvent<K, V> carried;

    /** `listener` may be null. */
    public LeveledCache(int maxLevels, IntFunction<LevelSpec> specs,
            RemovalListener<K, V> listener) {
        this.maxLevels = maxLevels;
        this.specs = specs;
        this.listener = listener;
        addLevel();
    }

    private void addLevel() {
        int index = levels.size();
        LevelSpec spec = specs.apply(index);
        levels.add(new CacheBuilder<K, V>()
                .capacity(spec.capacity)
                .policy(spec.policy)
                .listener(event -> left(index, event))
                .build());
    }

    /** Top level first. A value found lower down moves to L1. */
    public V get(K key) {
        for (int i = 0; i < levels.size(); i++) {
            V value = levels.get(i).get(key);
            if (value == null) continue;
            if (i > 0) store(0, take(key, i));
            return value;
        }
        return null;
    }

    /** A write goes to L1. */
    public void put(K key, V value) {
        levels.get(0).put(key, value);
    }

    /** Take an entry out of a level without it counting as an exit. */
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

    /** Put a carried entry into a level. */
    private void store(int level, RemovalEvent<K, V> entry) {
        levels.get(level).put(entry.key, entry.value);
    }

    /** A level's own listener. Called after that level's lock is released. */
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

    /** A real exit: tell the outside. */
    private void exited(RemovalEvent<K, V> event) {
        if (listener != null) listener.onRemoval(event);
    }

    public int levels() {
        return levels.size();
    }

    public List<K> keys(int level) {
        return levels.get(level).keys();
    }
}
