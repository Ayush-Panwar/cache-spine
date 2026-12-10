package strategies;

import java.util.List;

/**
 * The rule for who leaves. The cache tells it what happened to each key. When the
 * cache is full, the cache asks it for one key to let go. It holds keys, never
 * values.
 */
public interface EvictionPolicy<K> {

    /** A key the cache did not hold has been stored. */
    void onInsert(K key);

    /** A held key was read. */
    void onRead(K key);

    /** A held key was given a new value. */
    void onWrite(K key);

    /** Picks the key that leaves, forgets it, returns it. */
    K evict();

    /** A held key left, and this rule did not choose it. Forget the key. */
    void remove(K key);

    /** Every key held. The next to leave is LAST. */
    List<K> keys();
}
