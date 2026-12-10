package lab.u01.steps.s7;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lab.u01.steps.s4.Node;
import lab.u01.steps.s6.NodeList;

/** Step 7. A capacity below 1, a null key and a null value are refused. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final NodeList<K, V> list = new NodeList<>();

    public Cache(int capacity) {
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            list.moveToFront(node);
            return node.value;
        }
        return null;
    }

    public void put(K key, V value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            list.moveToFront(node);
            return;
        }
        node = new Node<>(key, value);
        map.put(key, node);
        list.addFirst(node);
        if (map.size() > capacity) {
            Node<K, V> victim = list.last();
            list.unlink(victim);
            map.remove(victim.key);
        }
    }

    public int size() {
        return map.size();
    }

    /** The keys, the one that would be evicted first at the front. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> node : list.coldFirst()) keys.add(node.key);
        return keys;
    }
}
