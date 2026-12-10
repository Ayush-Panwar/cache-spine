package lab.u01.steps.s1;

import java.util.HashMap;
import java.util.Map;

/** Step 1. A map with two methods in front of it. */
public class Cache<K, V> {
    private final Map<K, V> map = new HashMap<>();

    public V get(K key) {
        return map.get(key);
    }

    public void put(K key, V value) {
        map.put(key, value);
    }

    public int size() {
        return map.size();
    }
}
