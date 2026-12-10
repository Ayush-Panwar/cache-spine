package models;

/** One cached pair. Its place in any order belongs to the rule, not to it. */
public class Entry<K, V> {
    public static final long NEVER = Long.MAX_VALUE;

    public final K key;
    public V value;
    public long ttl;                // its time to live in ticks; 0 means none
    public long deadline = NEVER;   // from this tick on it is not served

    public Entry(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
