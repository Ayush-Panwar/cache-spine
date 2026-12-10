package lab.u11.steps.s4;

import java.util.ArrayList;
import java.util.List;
import java.util.function.IntFunction;
import lab.u11.steps.s2.LevelSpec;
import models.RemovalCause;
import models.RemovalEvent;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 4. It starts with one level. The last level, when it is full, makes the
 * next one, up to the number allowed.
 */
public final class LeveledCache<K, V> {
    private final List<Cache<K, V>> levels = new ArrayList<>();
    private final int maxLevels;
    private final IntFunction<LevelSpec> specs;

    public LeveledCache(int maxLevels, IntFunction<LevelSpec> specs) {
        this.maxLevels = maxLevels;
        this.specs = specs;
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

    /** Top level first. */
    public V get(K key) {
        for (int i = 0; i < levels.size(); i++) {
            V value = levels.get(i).get(key);
            if (value == null) continue;
            return value;
        }
        return null;
    }

    /** A write goes to L1. */
    public void put(K key, V value) {
        levels.get(0).put(key, value);
    }

    /** A level's own listener. Called after that level's lock is released. */
    private void left(int index, RemovalEvent<K, V> event) {
        if (event.cause == RemovalCause.EVICTED) {
            if (index + 1 == levels.size() && levels.size() < maxLevels) addLevel();
            if (index + 1 < levels.size()) {
                levels.get(index + 1).put(event.key, event.value);
            }
        }
    }

    public int levels() {
        return levels.size();
    }

    public List<K> keys(int level) {
        return levels.get(level).keys();
    }
}
