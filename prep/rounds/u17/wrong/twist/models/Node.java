package models;

/**
 * One entry of the cache. The map points at it; the list links it into its order.
 * It never crosses the public API: callers see keys and values, never a node.
 */
public final class Node<K, V> {
    public final K key;
    public V value;
    public Node<K, V> prev;
    public Node<K, V> next;
    public int uses;

    public Node(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
