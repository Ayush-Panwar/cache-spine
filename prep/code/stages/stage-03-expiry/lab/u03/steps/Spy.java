package lab.u03.steps;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import models.Node;
import strategies.EvictionPolicy;

/**
 * A rule that passes every call to the rule inside it and writes down what it was
 * told. The lab programs use it to hear what the cache says to its rule when an
 * entry expires, and to read a node's use count, without looking inside the cache.
 */
public final class Spy<K, V> implements EvictionPolicy<K, V> {
    private final EvictionPolicy<K, V> inner;
    private final List<String> calls = new ArrayList<>();
    /** The key of every node the rule was told to forget, in order. */
    public final List<K> removed = new ArrayList<>();
    /** The node most recently inserted for each key. */
    public final Map<K, Node<K, V>> nodes = new HashMap<>();

    public Spy(EvictionPolicy<K, V> inner) {
        this.inner = inner;
    }

    public void onInsert(Node<K, V> node) {
        calls.add("onInsert(" + node.key + ")");
        nodes.put(node.key, node);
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

    /** The calls since this was last asked, as one string. */
    public String sinceLast() {
        String said = calls.isEmpty() ? "nothing" : String.join(", ", calls);
        calls.clear();
        return said;
    }
}
