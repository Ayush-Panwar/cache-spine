package models;

/** One cached pair. Its place in any order belongs to the rule, not to it. */
public class Entry<K, V> {
    public final K key;
    public V value;

    public Entry(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
