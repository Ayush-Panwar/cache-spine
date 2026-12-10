package lab.u10.steps.s2;

import models.DependencyGraph;
import models.Node;
import strategies.EvictionPolicy;

/**
 * Step 2's guard, written out in full: a rule that holds another rule. Four of its
 * five methods only pass the call on; the fifth is the one thing it has to say.
 * Step 4 moves the four into a class of their own.
 */
public final class ParentGuard<K, V> implements EvictionPolicy<K, V> {
    private final EvictionPolicy<K, V> inner;
    private final DependencyGraph<K> graph;

    public ParentGuard(EvictionPolicy<K, V> inner, DependencyGraph<K> graph) {
        this.inner = inner;
        this.graph = graph;
    }

    public void onInsert(Node<K, V> node) {
        inner.onInsert(node);
    }

    public void onAccess(Node<K, V> node) {
        inner.onAccess(node);
    }

    public void onRemove(Node<K, V> node) {
        inner.onRemove(node);
    }

    public Iterable<Node<K, V>> coldFirst() {
        return inner.coldFirst();
    }

    public boolean protects(Node<K, V> node) {
        return graph.hasDependents(node.key);
    }
}
