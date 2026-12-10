package lab.u01.steps.s3;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Step 3. The order of use, kept as a list of keys. Correct, and it searches. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, V> map = new HashMap<>();
    private final List<K> order = new ArrayList<>();   // coldest first
    public long steps;                                 // measuring only

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        if (!map.containsKey(key)) return null;
        moveToHotEnd(key);
        return map.get(key);
    }

    public void put(K key, V value) {
        if (map.containsKey(key)) {
            moveToHotEnd(key);
        } else {
            if (map.size() == capacity) {
                K victim = order.remove(0);            // the coldest key
                map.remove(victim);
            }
            order.add(key);
        }
        map.put(key, value);
    }

    private void moveToHotEnd(K key) {
        int i = 0;
        steps++;
        while (!order.get(i).equals(key)) {            // the search
            i++;
            steps++;
        }
        order.remove(i);
        order.add(key);
    }

    public int size() {
        return map.size();
    }
}
