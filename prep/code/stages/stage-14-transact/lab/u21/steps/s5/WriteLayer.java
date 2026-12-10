package lab.u21.steps.s5;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import models.Write;

/**
 * Step 5: the layer also remembers the version of each key as it first saw it.
 */
public final class WriteLayer<K, V> {
    private final Map<K, Write<V>> writes = new LinkedHashMap<>();
    private final Map<K, Long> seen = new HashMap<>();

    public void put(K key, Write<V> write) {
        writes.put(key, write);
    }

    public boolean contains(K key) {
        return writes.containsKey(key);
    }

    public Write<V> get(K key) {
        return writes.get(key);
    }

    /**
     * Remember the version this key had when the layer first read or wrote it.
     * Later calls change nothing.
     */
    public void saw(K key, long version) {
        seen.putIfAbsent(key, version);
    }

    public Map<K, Write<V>> writes() {
        return writes;
    }

    public Map<K, Long> seen() {
        return seen;
    }

    public boolean isEmpty() {
        return writes.isEmpty();
    }
}
