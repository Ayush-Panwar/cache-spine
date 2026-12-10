//@file 14
package models;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * A set of writes that is not in the cache yet, and the version of each key as this
 * layer first
 * saw it. A transaction is a stack of these. The cache applies one whole, or none
 * of it.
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

    /**
     * Take a later layer's writes on top of this one's. What this layer saw first
     * stays what it saw.
     */
    public void absorb(WriteLayer<K, V> later) {
        writes.putAll(later.writes);
        for (Map.Entry<K, Long> e : later.seen.entrySet()) {
            seen.putIfAbsent(e.getKey(), e.getValue());
        }
    }
}
