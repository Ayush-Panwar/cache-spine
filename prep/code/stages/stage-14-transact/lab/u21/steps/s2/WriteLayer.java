package lab.u21.steps.s2;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Step 2: a set of writes that is not in the cache yet, in the order they were
 * made. A second write to a key replaces the first.
 */
public final class WriteLayer<K, V> {
    private final Map<K, Write<V>> writes = new LinkedHashMap<>();

    public void put(K key, Write<V> write) {
        writes.put(key, write);
    }

    public boolean contains(K key) {
        return writes.containsKey(key);
    }

    public Write<V> get(K key) {
        return writes.get(key);
    }

    public Map<K, Write<V>> writes() {
        return writes;
    }

    public boolean isEmpty() {
        return writes.isEmpty();
    }
}
