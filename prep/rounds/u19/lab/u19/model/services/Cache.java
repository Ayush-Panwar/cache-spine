package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.DependencyGraph;
import models.Node;
import models.NodeList;

/**
 * An LRU cache whose entries can depend on each other. Not thread-safe: one lock
 * around every public method is the next step, and it was said, not built.
 */
public class Cache<K, V> {
    private final int capacity;
    private final boolean skipParents;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final NodeList<K, V> list = new NodeList<>();
    private final DependencyGraph<K> graph = new DependencyGraph<>();

    public Cache(int capacity) {
        this(capacity, false);
    }

    /** skipParents: an entry that others are computed from is never the victim. */
    public Cache(int capacity, boolean skipParents) {
        if (capacity <= 0) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.skipParents = skipParents;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node == null) return null;
        list.moveToFront(node);
        return node.value;
    }

    public int size() {
        return map.size();
    }

    /** The keys, the least recently used first. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> n = list.last(); n != null; n = list.hotter(n)) {
            keys.add(n.key);
        }
        return keys;
    }

    public void put(K key, V value) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            list.moveToFront(node);
            // the value changed, so everything computed from it is wrong now
            for (K dependent : graph.order(key)) {
                Node<K, V> stale = map.get(dependent);
                if (stale != null) exit(stale);
            }
            return;
        }
        if (map.size() == capacity) exit(victim());
        node = new Node<>(key, value);
        map.put(key, node);
        list.addFirst(node);
    }

    /**
     * The least recently used entry that may leave. Under skipParents there is
     * always one: a graph with no cycle has an entry nothing is computed from.
     */
    private Node<K, V> victim() {
        Node<K, V> node = list.last();
        while (skipParents && graph.hasDependents(node.key)) {
            node = list.hotter(node);
        }
        return node;
    }

    /** The one way out: the entry, its edges, and everything computed from it. */
    private void exit(Node<K, V> node) {
        map.remove(node.key);
        list.unlink(node);
        for (K child : graph.remove(node.key)) {
            Node<K, V> dependent = map.get(child);
            if (dependent != null) exit(dependent);
        }
    }

    /** child is computed from parent. Both must be here; a cycle is refused. */
    public void addDependency(K child, K parent) {
        if (!map.containsKey(child) || !map.containsKey(parent)) {
            throw new IllegalStateException("both entries must be in the cache");
        }
        graph.add(child, parent);
    }

    /** Everything computed from key, each after everything it is computed from. */
    public List<K> order(K key) {
        return graph.order(key);
    }
}
