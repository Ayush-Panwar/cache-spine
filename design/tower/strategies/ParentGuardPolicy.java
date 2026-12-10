//@file 10
package strategies;

import models.DependencyGraph;
import models.Node;

/**
 * "Skip": an entry that others are computed from is not evicted while they are
 * live.
 */
public final class ParentGuardPolicy<K, V> extends PolicyWrapper<K, V> {
    private final DependencyGraph<K> graph;

    public ParentGuardPolicy(EvictionPolicy<K, V> inner, DependencyGraph<K> graph) {
        super(inner);
        this.graph = graph;
    }

    @Override
    public boolean protects(Node<K, V> node) {
        return graph.hasDependents(node.key) || inner.protects(node);
    }
}
