//@file 14
package strategies;

import java.util.Deque;
import models.WriteLayer;

/**
 * What COMMIT means when transactions are nested. Given the open layers, innermost
 * on top, it
 * returns the write-set to apply to the cache now, or null if nothing reaches the
 * cache yet.
 */
public interface CommitRule<K, V> {
    WriteLayer<K, V> commit(Deque<WriteLayer<K, V>> layers);
}
