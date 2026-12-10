//@file 14
package strategies;

import java.util.Deque;
import models.WriteLayer;

/**
 * An inner COMMIT hands its writes to the transaction around it. Only the outermost
 * COMMIT reaches the cache.
 */
public final class MergeIntoParent<K, V> implements CommitRule<K, V> {
    public WriteLayer<K, V> commit(Deque<WriteLayer<K, V>> layers) {
        WriteLayer<K, V> top = layers.pop();
        if (layers.isEmpty()) return top;
        layers.peek().absorb(top);
        return null;
    }
}
