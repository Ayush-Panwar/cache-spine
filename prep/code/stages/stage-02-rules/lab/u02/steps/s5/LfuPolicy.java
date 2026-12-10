package lab.u02.steps.s5;

import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import java.util.TreeSet;
import lab.u02.steps.s2.EvictionPolicy;
import models.Node;
import models.NodeList;

/**
 * Least frequently used. One list per use count, and the lowest count that has a
 * list.
 * Among equal counts the least recently used leaves first. Insert, use and remove
 * are O(1).
 */
public final class LfuPolicy<K, V> implements EvictionPolicy<K, V> {
    private final Map<Integer, NodeList<K, V>> buckets = new HashMap<>();
    private int minFreq;

    public void onInsert(Node<K, V> node) {
        node.freq = 1;
        minFreq = 1;
        bucket(1).addFirst(node);
    }

    public void onAccess(Node<K, V> node) {
        leave(node);
        node.freq++;
        bucket(node.freq).addFirst(node);
    }

    public void onRemove(Node<K, V> node) {
        leave(node);
    }

    private NodeList<K, V> bucket(int freq) {
        return buckets.computeIfAbsent(freq, f -> new NodeList<>());
    }

    /**
     * Take the node out of its count's list. If that empties the lowest list, the
     * lowest count
     * moves up by one: exact when the node is about to join the next list (a use),
     * and a guess
     * otherwise, which coldFirst checks before it trusts it.
     */
    private void leave(Node<K, V> node) {
        NodeList<K, V> list = buckets.get(node.freq);
        list.unlink(node);
        if (!list.isEmpty()) return;
        buckets.remove(node.freq);
        if (minFreq == node.freq) minFreq++;
    }

    /**
     * The lowest count's list first, reached in O(1). Only a caller that needs more
     * victims than
     * that list holds, or a lowest count left wrong by a removal, pays for sorting
     * the counts.
     */
    public Iterable<Node<K, V>> coldFirst() {
        return () -> new Iterator<>() {
            private final NodeList<K, V> lowest = buckets.get(minFreq);
            private Iterator<Node<K, V>> nodes = lowest == null
                    ? Collections.emptyIterator() : lowest.coldFirst().iterator();
            private Iterator<Integer> counts;

            public boolean hasNext() {
                while (!nodes.hasNext()) {
                    if (counts == null) {
                        TreeSet<Integer> rest = new TreeSet<>(buckets.keySet());
                        if (lowest != null) rest.remove(minFreq);
                        counts = rest.iterator();
                    }
                    if (!counts.hasNext()) return false;
                    nodes = buckets.get(counts.next()).coldFirst().iterator();
                }
                return true;
            }

            public Node<K, V> next() {
                hasNext();
                return nodes.next();
            }
        };
    }
}
