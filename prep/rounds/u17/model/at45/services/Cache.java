package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.Node;
import strategies.EvictionPolicy;
import strategies.LruPolicy;

/**
 * The cache: a map from each key to its node, and an order over the nodes that says
 * which one leaves when there is no room.
 * The order belongs to the eviction rule, which is handed each node.
 */
public class Cache<K, V> {
    private int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private EvictionPolicy<K, V> policy;

    public Cache(int capacity) {
        this(capacity, new LruPolicy<>());
    }

    public Cache(int capacity, EvictionPolicy<K, V> policy) {
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
        this.policy = policy;
    }

    // ---- reading ----

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            policy.onAccess(node);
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
        for (Node<K, V> node : policy.coldFirst()) keys.add(node.key);
        return keys;
    }

    // ---- writing ----

    public void put(K key, V value) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        Node<K, V> node = map.get(key);
        if (node == null && map.size() == capacity) {
            Node<K, V> victim = policy.coldFirst().iterator().next();
            policy.onRemove(victim);
            map.remove(victim.key);
        }
        if (node != null) {
            node.value = value;
            policy.onAccess(node);
        } else {
            node = new Node<>(key, value);
            map.put(key, node);
            policy.onInsert(node);
        }
    }
}
