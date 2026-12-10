//@file 14
package strategies;

import java.util.Deque;
import java.util.Iterator;
import models.WriteLayer;

/**
 * One COMMIT saves every open transaction, outermost first so that an inner write
 * wins, and closes them all.
 */
public final class CommitAll<K, V> implements CommitRule<K, V> {
    public WriteLayer<K, V> commit(Deque<WriteLayer<K, V>> layers) {
        WriteLayer<K, V> all = new WriteLayer<>();
        Iterator<WriteLayer<K, V>> outermostFirst = layers.descendingIterator();
        while (outermostFirst.hasNext()) all.absorb(outermostFirst.next());
        layers.clear();
        return all;
    }
}
