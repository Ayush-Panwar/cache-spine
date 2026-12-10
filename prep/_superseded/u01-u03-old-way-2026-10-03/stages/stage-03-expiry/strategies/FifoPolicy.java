package strategies;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;

/** First in, first out: the key stored longest ago leaves. A use is ignored. */
public class FifoPolicy<K> implements EvictionPolicy<K> {
    // Oldest first. A set that keeps arrival order, so any key can leave in O(1).
    private final LinkedHashSet<K> queue = new LinkedHashSet<>();

    @Override
    public void onInsert(K key) {
        queue.add(key);
    }

    @Override
    public void onRead(K key) {
    }

    @Override
    public void onWrite(K key) {
    }

    @Override
    public K evict() {
        K oldest = queue.iterator().next();
        queue.remove(oldest);
        return oldest;
    }

    /** O(1): a hash lookup, where a plain queue would search. */
    @Override
    public void remove(K key) {
        queue.remove(key);
    }

    @Override
    public List<K> keys() {
        List<K> keys = new ArrayList<>(queue);
        Collections.reverse(keys);
        return keys;
    }
}
