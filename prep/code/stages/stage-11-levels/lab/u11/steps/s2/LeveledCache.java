package lab.u11.steps.s2;

import java.util.ArrayList;
import java.util.List;
import java.util.function.IntFunction;
import services.Cache;
import services.CacheBuilder;

/**
 * Step 2. A list of whole caches, each built by the same builder. A write goes to
 * the first; a read goes down the list until it finds the key.
 */
public final class LeveledCache<K, V> {
    private final List<Cache<K, V>> levels = new ArrayList<>();
    private final IntFunction<LevelSpec> specs;

    public LeveledCache(int maxLevels, IntFunction<LevelSpec> specs) {
        this.specs = specs;
        for (int i = 0; i < maxLevels; i++) addLevel();
    }

    private void addLevel() {
        LevelSpec spec = specs.apply(levels.size());
        levels.add(new CacheBuilder<K, V>()
                .capacity(spec.capacity)
                .policy(spec.policy)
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

    public int levels() {
        return levels.size();
    }

    public List<K> keys(int level) {
        return levels.get(level).keys();
    }
}
