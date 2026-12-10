package models;

/** One key and its value. It is also the node the rule links into its order. */
public final class Entry<K, V> {
    public final K key;
    public V value;

    /** The rule's two links. Only the rule told of this entry touches them. */
    public Entry<K, V> prev, next;

    public Entry(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
