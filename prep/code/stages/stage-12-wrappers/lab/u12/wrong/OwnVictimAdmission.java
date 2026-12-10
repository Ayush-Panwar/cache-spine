package lab.u12.wrong;

import java.util.List;
import models.FrequencySketch;
import models.Node;
import strategies.EvictionPolicy;
import strategies.PolicyWrapper;

/**
 * WRONG. Admission that works out for itself who would leave: the coldest entry of
 * the rule inside it that the rule inside it does not protect. It ignores the list
 * the cache hands it. What it can see depends on where it sits: a protector
 * wrapped OUTSIDE it is invisible to it.
 */
public final class OwnVictimAdmission<K, V> extends PolicyWrapper<K, V> {
    private final FrequencySketch sketch = new FrequencySketch(256);

    public OwnVictimAdmission(EvictionPolicy<K, V> inner) {
        super(inner);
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
        for (Node<K, V> candidate : inner.coldFirst()) {
            if (inner.protects(candidate)) continue;
            return sketch.estimate(key) > sketch.estimate(candidate.key)
                    && inner.admit(key, victims);
        }
        return false;
    }
}
