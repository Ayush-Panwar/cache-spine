package strategies;

import java.util.List;
import models.Node;

/**
 * A rule around a rule. It passes everything through to the rule inside; a subclass
 * overrides the
 * one question it has an opinion about. The cache cannot tell a wrapped rule from a
 * plain one.
 */
public abstract class PolicyWrapper<K, V> implements EvictionPolicy<K, V> {
    protected final EvictionPolicy<K, V> inner;

    protected PolicyWrapper(EvictionPolicy<K, V> inner) {
        this.inner = inner;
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

    public Iterable<Node<K, V>> hotFirst() {
        return inner.hotFirst();
    }

    public boolean protects(Node<K, V> node) {
        return inner.protects(node);
    }

    public boolean admit(K key, List<Node<K, V>> victims) {
        return inner.admit(key, victims);
    }
}
