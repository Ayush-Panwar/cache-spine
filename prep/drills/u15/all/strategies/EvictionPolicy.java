package strategies;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import models.Node;

/**
 * The eviction rule. The cache tells it what happened to a node; the rule keeps the
 * nodes in its
 * order, using the node's own prev and next, and says which is coldest. It never
 * touches the map.
 */
public interface EvictionPolicy<K, V> {
    /** A new node entered the cache. */
    void onInsert(Node<K, V> node);

    /** A node was read, or its value was replaced. */
    void onAccess(Node<K, V> node);

    /** A node left the cache, for any reason. Forget it. */
    void onRemove(Node<K, V> node);

    /** Every node the rule holds, the one it would evict first at the front. */
    Iterable<Node<K, V>> coldFirst();

    /**
     * Every node, the one the rule would evict last at the front. The default
     * turns coldFirst() round, O(n); a rule that keeps one list starts at its hot
     * end instead.
     */
    default Iterable<Node<K, V>> hotFirst() {
        List<Node<K, V>> all = new ArrayList<>();
        for (Node<K, V> node : coldFirst()) all.add(node);
        Collections.reverse(all);
        return all;
    }

    /**
     * May this node not be evicted? A plain rule protects nothing; a wrapper may.
     */
    default boolean protects(Node<K, V> node) {
        return false;
    }

    /**
     * Is a new key worth the entries that would leave for it? A plain rule admits
     * everything.
     */
    default boolean admit(K key, List<Node<K, V>> victims) {
        return true;
    }
}
