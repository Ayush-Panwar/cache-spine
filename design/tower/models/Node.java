//@file 1
package models;

/**
 * One entry of the cache. The map points at it; the list links it into its order.     //@1-1
 * One entry of the cache. The map points at it; the rule links it into its order.     //@2
 * It never crosses the public API: callers see keys and values, never a node.
 * Every per-entry attribute a concern needs is one more field here.     //@2
 */
public final class Node<K, V> {
    public final K key;
    public V value;
    public Node<K, V> prev;
    public Node<K, V> next;
    public int freq;                 // LFU: how many times it was used     //@2
    public boolean referenced;       // CLOCK: read since the hand passed     //@2
    public long ttl;                 // 0: it never expires     //@3
    public long expiresAt = Long.MAX_VALUE;     // the tick it stops being live     //@3
    public int weight = 1;           // what it costs of the capacity     //@6
    public boolean absent;           // "the loader found nothing", remembered     //@7
    public boolean dirty;            // written here, not yet in the store     //@8
    public long cost = 1;            // what it costs to compute again     //@10
    public boolean pinned;           // never chosen as a victim     //@12
    public long version;             // the number of the write that made it     //@14

    public Node(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
