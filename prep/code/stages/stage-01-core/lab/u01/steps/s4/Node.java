package lab.u01.steps.s4;

/** Step 4. One entry: the key, the value, and its two neighbours in the order. */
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
