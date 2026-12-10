package strategies;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

/**
 * Most recently used: the key used last leaves. One reference answer for the
 * ten-minute rep; open it after your own attempt, not before.
 */
public class MruPolicy<K> implements EvictionPolicy<K> {
    private final LinkedHashSet<K> order = new LinkedHashSet<>();   // used last = last

    @Override
    public void onInsert(K key) {
        order.add(key);
    }

    @Override
    public void onRead(K key) {
        order.remove(key);
        order.add(key);
    }

    @Override
    public void onWrite(K key) {
        onRead(key);
    }

    @Override
    public K evict() {
        return order.removeLast();   // LinkedHashSet has this from Java 21 on
    }

    @Override
    public List<K> keys() {
        return new ArrayList<>(order);
    }
}
