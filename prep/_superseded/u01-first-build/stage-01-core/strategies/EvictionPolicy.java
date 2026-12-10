package strategies;

import java.util.Iterator;
import models.Entry;

/**
 * The eviction seam. The cache tells the rule what happened to an entry, and
 * asks it who could leave. The rule never removes anything itself.
 */
public interface EvictionPolicy<K, V> {

    /** A new entry was stored. */
    void onInsert(Entry<K, V> entry);

    /** A held entry was read. */
    void onRead(Entry<K, V> entry);

    /** A held entry was given a new value. */
    void onWrite(Entry<K, V> entry);

    /** An entry left the cache, for any reason. Forget it. */
    void onRemove(Entry<K, V> entry);

    /**
     * The candidates to leave, coldest first. Asking changes nothing: the cache may
     * look at several, skip some, and take none.
     */
    Iterator<Entry<K, V>> coldFirst();
}
