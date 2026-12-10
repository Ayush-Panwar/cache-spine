//@file 10
package strategies;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.function.ToLongFunction;
import models.Node;

/**
 * The victim whose loss costs least to make good: candidates in order of impact,
 * lowest first.
 * Equal impacts keep the inner rule's order (the sort is stable). The cache
 * supplies the impact
 * of a node; this class only orders by it. It sorts every candidate on each
 * eviction: O(n log n),
 * plus the cost of each impact.
 */
public final class LeastImpactPolicy<K, V> extends PolicyWrapper<K, V> {
    private final ToLongFunction<Node<K, V>> impact;

    public LeastImpactPolicy(EvictionPolicy<K, V> inner,
            ToLongFunction<Node<K, V>> impact) {
        super(inner);
        this.impact = impact;
    }

    @Override
    public Iterable<Node<K, V>> coldFirst() {
        List<Node<K, V>> order = new ArrayList<>();
        for (Node<K, V> node : inner.coldFirst()) order.add(node);
        order.sort(Comparator.comparingLong(impact));
        return order;
    }
}
