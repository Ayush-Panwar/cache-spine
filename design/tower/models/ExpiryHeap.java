//@file 3
package models;

import java.util.HashMap;
import java.util.Map;
import java.util.PriorityQueue;

/**
 * Deadlines, earliest first. A pair is (deadline, node). A pair is never searched
 * for and removed:
 * when it comes to the top, the cache checks whether it is still true.
 */
public final class ExpiryHeap<K, V> {
    private record Due<K, V>(long at, Node<K, V> node) {
    }

    private final PriorityQueue<Due<K, V>> heap =
            new PriorityQueue<>((a, b) -> Long.compare(a.at(), b.at()));

    public void add(Node<K, V> node) {
        heap.add(new Due<>(node.expiresAt, node));
    }

    /**
     * The node of the earliest pair if that pair is due, with the pair removed.
     * Null if nothing is due.
     */
    public Node<K, V> pollDue(long now) {
        Due<K, V> top = heap.peek();
        if (top == null || top.at() > now) return null;
        return heap.poll().node();
    }

    public int size() {
        return heap.size();
    }

    /** For the audit: the earliest pair each key has. */
    public Map<K, Long> earliest() {
        Map<K, Long> out = new HashMap<>();
        for (Due<K, V> due : heap) out.merge(due.node().key, due.at(), Math::min);
        return out;
    }
}
