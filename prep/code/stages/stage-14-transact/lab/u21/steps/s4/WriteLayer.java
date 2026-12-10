package lab.u21.steps.s4;

import java.util.LinkedHashMap;
import java.util.Map;
import models.Write;

/**
 * Step 4: the layer of step 2, holding the write that carries a deadline. Nothing
 * else changed.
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
