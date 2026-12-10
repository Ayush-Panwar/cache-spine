package lab.u02.steps;

import java.util.ArrayList;
import java.util.List;
import lab.u02.steps.s2.EvictionPolicy;
import models.Node;

/**
 * A rule that does nothing of its own: it passes every call to the rule inside and
 * writes down what it was told. The step programs use it to see what the cache says
 * to its rule, and which node left, without looking inside the cache.
 */
public final class Spy<K, V> implements EvictionPolicy<K, V> {
    private final EvictionPolicy<K, V> inner;
    public final List<String> calls = new ArrayList<>();
    public final List<K> removed = new ArrayList<>();

    public Spy(EvictionPolicy<K, V> inner) {
        this.inner = inner;
    }

    public void onInsert(Node<K, V> node) {
        calls.add("onInsert(" + node.key + ")");
        inner.onInsert(node);
    }

    public void onAccess(Node<K, V> node) {
        calls.add("onAccess(" + node.key + ")");
        inner.onAccess(node);
    }

    public void onRemove(Node<K, V> node) {
        calls.add("onRemove(" + node.key + ")");
        removed.add(node.key);
        inner.onRemove(node);
    }

    public Iterable<Node<K, V>> coldFirst() {
        calls.add("coldFirst()");
        return inner.coldFirst();
    }

    /** The calls since the last time this was asked, as one string. */
    public String sinceLast() {
        String said = calls.isEmpty() ? "nothing" : String.join(", ", calls);
        calls.clear();
        return said;
    }
}
