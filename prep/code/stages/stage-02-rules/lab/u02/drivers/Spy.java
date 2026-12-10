package lab.u02.drivers;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import models.Node;
import strategies.EvictionPolicy;

/**
 * A rule around a rule, for the drivers that run the finished cache: it passes every
 * call on, remembers which keys were removed, and keeps hold of each node so a driver
 * can read a node's count or bit without asking the rule to sweep.
 */
public final class Spy<K, V> implements EvictionPolicy<K, V> {
    public final EvictionPolicy<K, V> inner;
    public final List<K> removed = new ArrayList<>();
    public final Map<K, Node<K, V>> nodes = new LinkedHashMap<>();

    public Spy(EvictionPolicy<K, V> inner) {
        this.inner = inner;
    }

    public void onInsert(Node<K, V> node) {
        nodes.put(node.key, node);
        inner.onInsert(node);
    }

    public void onAccess(Node<K, V> node) {
        inner.onAccess(node);
    }

    public void onRemove(Node<K, V> node) {
        nodes.remove(node.key);
        removed.add(node.key);
        inner.onRemove(node);
    }

    public Iterable<Node<K, V>> coldFirst() {
        return inner.coldFirst();
    }
}
