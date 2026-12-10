package lab.u12.wrong;

import java.util.List;
import models.FrequencySketch;
import models.Node;
import strategies.EvictionPolicy;
import strategies.PolicyWrapper;

/**
 * WRONG. Admission as it is usually described: "the new key against the victim".
 * It compares the new key with the first entry that would leave and no other. With
 * every entry the same size there is only one victim and this is right. With a
 * budget in bytes it is not.
 */
public final class FirstVictimAdmission<K, V> extends PolicyWrapper<K, V> {
    private final FrequencySketch sketch = new FrequencySketch(256);

    public FirstVictimAdmission(EvictionPolicy<K, V> inner) {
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
        Node<K, V> victim = victims.get(0);
        return sketch.estimate(key) > sketch.estimate(victim.key)
                && inner.admit(key, victims);
    }
}
