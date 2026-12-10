package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.Node;
import models.NodeList;

/**
 * The cache: a map from each key to its node, and an order over the nodes that says
 * which one leaves when there is no room.
 */
public class Cache<K, V> {
    private int capacity;
    private final boolean leastOften;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final NodeList<K, V> list = new NodeList<>();

    public Cache(int capacity) {
        this(capacity, false);
    }

    public Cache(int capacity, boolean leastOften) {
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
        this.leastOften = leastOften;
    }

    // ---- reading ----

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.uses++;
            list.moveToFront(node);
            return node.value;
        }
        return null;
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

    // ---- writing ----

    public void put(K key, V value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> node = map.get(key);
        if (node == null && map.size() == capacity) {
            Node<K, V> victim = leastOften ? leastUsed() : list.last();
            list.unlink(victim);
            map.remove(victim.key);
        }
        if (node != null) {
            node.value = value;
            node.uses++;
            list.moveToFront(node);
        } else {
            node = new Node<>(key, value);
            node.uses = 1;
            map.put(key, node);
            list.addFirst(node);
        }
    }

    /** The fewest uses; among equals the coldest, because the walk starts there. */
    private Node<K, V> leastUsed() {
        Node<K, V> least = null;
        for (Node<K, V> node : list.coldFirst()) {
            if (least == null || node.uses < least.uses) least = node;
        }
        return least;
    }
}
