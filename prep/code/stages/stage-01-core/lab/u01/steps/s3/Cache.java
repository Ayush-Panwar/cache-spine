package lab.u01.steps.s3;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Step 3. The order of use, kept as a list of keys: coldest first. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, V> map = new HashMap<>();
    private final List<K> order = new ArrayList<>();
    public long work;                 // cells of the list touched, for the run

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        V value = map.get(key);
        if (value != null) use(key);
        return value;
    }

    public void put(K key, V value) {
        boolean fresh = !map.containsKey(key);
        map.put(key, value);
        if (fresh) order.add(key);
        else use(key);
        if (map.size() > capacity) {
            K coldest = order.remove(0);
            map.remove(coldest);
        }
    }

    /** The key was used: take it out of its place and put it at the hot end. */
    private void use(K key) {
        for (int i = 0; i < order.size(); i++) {
            work++;                                   // looked at one cell
            if (order.get(i).equals(key)) {
                work += order.size() - 1 - i;         // remove(i) shifts the rest
                order.remove(i);
                break;
            }
        }
        order.add(key);
    }

    public int size() {
        return map.size();
    }

    /** The keys, coldest first. */
    public List<K> keys() {
        return new ArrayList<>(order);
    }
}
