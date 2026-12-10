package lab.u12.steps.s4;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.Node;
import strategies.EvictionPolicy;
import strategies.PolicyWrapper;

/**
 * Step 4's admission: it counts, exactly, how often each key was asked for, and
 * lets a new key in only if it was asked for more often than everything that would
 * leave for it. One count per key it has EVER seen: nothing is ever taken out of
 * the map. A stand-in from the lab; the stage's version is TinyLfuPolicy.
 */
public final class ExactAdmission<K, V> extends PolicyWrapper<K, V> {
    private final Map<K, Integer> asked = new HashMap<>();

    public ExactAdmission(EvictionPolicy<K, V> inner) {
        super(inner);
    }

    @Override
    public void onAccess(Node<K, V> node) {
        asked.merge(node.key, 1, Integer::sum);
        inner.onAccess(node);
    }

    @Override
    public boolean admit(K key, List<Node<K, V>> victims) {
        int mine = asked.merge(key, 1, Integer::sum);
        if (victims.isEmpty()) return inner.admit(key, victims);
        long theirs = 0;
        for (Node<K, V> victim : victims) {
            theirs += asked.getOrDefault(victim.key, 0);
        }
        return mine > theirs && inner.admit(key, victims);
    }

    /** How many keys it is keeping a count for. */
    public int tracked() {
        return asked.size();
    }
}
