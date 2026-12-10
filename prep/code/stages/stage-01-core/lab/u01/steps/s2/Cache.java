package lab.u01.steps.s2;

import java.util.HashMap;
import java.util.Map;

/** Step 2. A capacity: when there is one entry too many, some entry leaves. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, V> map = new HashMap<>();

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        return map.get(key);
    }

    public void put(K key, V value) {
        map.put(key, value);
        if (map.size() > capacity) {
            K any = map.keySet().iterator().next();
            map.remove(any);
        }
    }

    public int size() {
        return map.size();
    }
}
