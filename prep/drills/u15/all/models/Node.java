package models;

import java.util.TreeMap;

/**
 * One entry of the cache. The map points at it; the rule links it into its order.
 * It never crosses the public API: callers see keys and values, never a node.
 * Every per-entry attribute a concern needs is one more field here.
 */
public final class Node<K, V> {
    public final K key;
    public V value;
    public Node<K, V> prev;
    public Node<K, V> next;
    public int freq;                 // LFU: how many times it was used
    public boolean referenced;       // CLOCK: read since the hand passed
    public long ttl;                 // 0: it never expires
    public long expiresAt = Long.MAX_VALUE;     // the tick it stops being live
    public int weight = 1;           // what it costs of the capacity
    public boolean absent;           // "the loader found nothing", remembered
    public boolean dirty;            // written here, not yet in the store
    public long cost = 1;            // what it costs to compute again
    public boolean pinned;           // never chosen as a victim
    public long version;             // the number of the write that made it
    // C13: the tick of each write, and the value it wrote
    public final TreeMap<Long, V> history = new TreeMap<>();

    public Node(K key, V value) {
        this.key = key;
        this.value = value;
    }
}
