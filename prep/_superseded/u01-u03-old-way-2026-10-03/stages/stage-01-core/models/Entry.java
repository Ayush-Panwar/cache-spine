package models;

/** One cached pair, and its place in the order of use. */
public class Entry<K, V> {
    public final K key;
    public V value;
    public Entry<K, V> prev;   // the hotter neighbour
    public Entry<K, V> next;   // the colder neighbour

    public Entry(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
