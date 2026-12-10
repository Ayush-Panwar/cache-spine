package lab.u02.steps.s2;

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
}
