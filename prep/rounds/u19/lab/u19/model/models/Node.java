package models;

/** One entry: the key, the value, and its place in the order of use. */
public final class Node<K, V> {
    public final K key;
    public V value;
    public Node<K, V> prev;
    public Node<K, V> next;

    public Node(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
