package lab.u01.steps.s2;

import java.util.HashMap;
import java.util.Map;

/** Step 2. A capacity. When full, a key leaves: whichever the map hands over. */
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
        if (!map.containsKey(key) && map.size() == capacity) {
            K victim = map.keySet().iterator().next();   // any key: no order
            map.remove(victim);
        }
        map.put(key, value);
    }

    public int size() {
        return map.size();
    }
}
