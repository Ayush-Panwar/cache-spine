//@file 8
package models;

/**
 * One write waiting for the store. A null value is a delete. The node is the entry
 * it came from, if any.
 */
public final class StoreWrite<K, V> {
    public final K key;
    public final V value;
    public final Node<K, V> node;

    public StoreWrite(K key, V value, Node<K, V> node) {
        this.key = key;
        this.value = value;
        this.node = node;
    }
}
