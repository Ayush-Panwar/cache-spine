package strategies;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** First in, first out: the key stored longest ago leaves. A use is ignored. */
public class FifoPolicy<K> implements EvictionPolicy<K> {
    private final ArrayDeque<K> queue = new ArrayDeque<>();   // oldest first

    @Override
    public void onInsert(K key) {
        queue.addLast(key);
    }

    @Override
    public void onRead(K key) {
    }

    @Override
    public void onWrite(K key) {
    }

    @Override
    public K evict() {
        return queue.pollFirst();
    }

    /** The first thing to try: ask the queue to find the key and take it out. */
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
