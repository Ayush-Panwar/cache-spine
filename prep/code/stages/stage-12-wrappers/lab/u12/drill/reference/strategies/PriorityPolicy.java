package strategies;

import java.util.Iterator;
import java.util.NoSuchElementException;
import java.util.TreeMap;
import java.util.function.ToIntFunction;
import models.Node;
import models.NodeList;

/**
 * The lowest priority leaves first; among equals, the least recently used. One
 * list per priority, the priorities kept sorted. A key's priority must not change
 * while the key is held. onInsert and onRemove are O(log p) for p priorities in
 * use, onAccess the same, and the walk is lazy: it costs what the caller reads.
 */
public final class PriorityPolicy<K, V> implements EvictionPolicy<K, V> {
    private final ToIntFunction<K> priority;
    private final TreeMap<Integer, NodeList<K, V>> lists = new TreeMap<>();

    public PriorityPolicy(ToIntFunction<K> priority) {
        this.priority = priority;
    }

    public void onInsert(Node<K, V> node) {
        lists.computeIfAbsent(priority.applyAsInt(node.key),
                p -> new NodeList<>()).addFirst(node);
    }

    public void onAccess(Node<K, V> node) {
        lists.get(priority.applyAsInt(node.key)).moveToFront(node);
    }

    public void onRemove(Node<K, V> node) {
        int p = priority.applyAsInt(node.key);
        NodeList<K, V> list = lists.get(p);
        list.unlink(node);
        if (list.isEmpty()) lists.remove(p);
    }

    public Iterable<Node<K, V>> coldFirst() {
        return () -> new Iterator<Node<K, V>>() {
            private final Iterator<NodeList<K, V>> each = lists.values().iterator();
            private Iterator<Node<K, V>> within = each.hasNext()
                    ? each.next().coldFirst().iterator() : null;

            public boolean hasNext() {
                while (within != null && !within.hasNext()) {
                    within = each.hasNext() ? each.next().coldFirst().iterator()
                            : null;
                }
                return within != null;
            }

            public Node<K, V> next() {
                if (!hasNext()) throw new NoSuchElementException();
                return within.next();
            }
        };
    }
}
