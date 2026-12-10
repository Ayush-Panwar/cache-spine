//@file 12
package strategies;

import java.util.List;
import models.FrequencySketch;
import models.Node;

/**
 * Admission. Every put of a new key and every use of a held one is counted in the
 * sketch. A new
 * key gets in only if it has been asked for more often than everything that would
 * leave for it:
 * one heavy newcomer has to beat the sum of the small entries it would push out,
 * not the first of them.
 */
public final class TinyLfuPolicy<K, V> extends PolicyWrapper<K, V> {
    private final FrequencySketch sketch;

    public TinyLfuPolicy(EvictionPolicy<K, V> inner) {
        this(inner, 256);
    }

    public TinyLfuPolicy(EvictionPolicy<K, V> inner, int width) {
        super(inner);
        this.sketch = new FrequencySketch(width);
    }

    @Override
    public void onAccess(Node<K, V> node) {
        sketch.increment(node.key);
        inner.onAccess(node);
    }

    @Override
    public boolean admit(K key, List<Node<K, V>> victims) {
        sketch.increment(key);
        if (victims.isEmpty()) return inner.admit(key, victims);
        long theirs = 0;
        for (Node<K, V> victim : victims) theirs += sketch.estimate(victim.key);
        return sketch.estimate(key) > theirs && inner.admit(key, victims);
    }
}
