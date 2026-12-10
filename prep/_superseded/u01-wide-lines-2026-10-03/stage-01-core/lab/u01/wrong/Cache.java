package lab.u01.wrong;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.Audit;
import models.Node;
import models.NodeList;

/** The wrong version: the victim leaves the list, and the map is never told. */
public class Cache<K, V> {
    private int capacity;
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

    public int size() {
        return map.size();
    }

    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> node : list.coldFirst()) keys.add(node.key);
        return keys;
    }

    public void put(K key, V value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> node = map.get(key);
        if (node == null && map.size() == capacity) {
            Node<K, V> victim = list.last();
            list.unlink(victim);
        }
        if (node != null) {
            node.value = value;
            list.moveToFront(node);
        } else {
            node = new Node<>(key, value);
            map.put(key, node);
            list.addFirst(node);
        }
    }

    public Audit<K> audit() {
        Audit<K> audit = new Audit<>();
        audit.capacity = capacity;
        audit.index.addAll(map.keySet());
        for (Node<K, V> node : list.coldFirst()) audit.order.add(node.key);
        return audit;
    }
}
