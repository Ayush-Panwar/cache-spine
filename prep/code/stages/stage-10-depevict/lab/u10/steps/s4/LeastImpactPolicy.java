package lab.u10.steps.s4;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import models.Node;
import strategies.EvictionPolicy;
import strategies.PolicyWrapper;

/**
 * Step 4's version: candidates in order of their OWN cost, lowest first. Equal
 * costs keep the inner rule's order (the sort is stable). It knows nothing of what
 * is computed from a node; step 5 hands it that.
 */
public final class LeastImpactPolicy<K, V> extends PolicyWrapper<K, V> {
    public LeastImpactPolicy(EvictionPolicy<K, V> inner) {
        super(inner);
    }

    @Override
    public Iterable<Node<K, V>> coldFirst() {
        List<Node<K, V>> order = new ArrayList<>();
        for (Node<K, V> node : inner.coldFirst()) order.add(node);
        order.sort(Comparator.comparingLong(node -> node.cost));
        return order;
    }
}
