package lab.u02.steps.s6;

import java.util.Iterator;
import lab.u02.steps.s2.EvictionPolicy;
import models.Node;
import models.NodeList;

/**
 * CLOCK, as second chance: nodes sit in arrival order and a use only sets a bit, so
 * a read moves
 * nothing. The sweep runs from the old end: a node with its bit set loses the bit
 * and goes to the
 * new end; a node with its bit clear is the candidate.
 *
 * The sweep changes bits and order while it only looks. That is the price of this
 * rule: asking it
 * for candidates is not free of effect, even when the caller then evicts nothing.
 */
public final class ClockPolicy<K, V> implements EvictionPolicy<K, V> {
    private final NodeList<K, V> ring = new NodeList<>();

    public void onInsert(Node<K, V> node) {
        node.referenced = false;
        ring.addFirst(node);
    }

    public void onAccess(Node<K, V> node) {
        node.referenced = true;
    }

    public void onRemove(Node<K, V> node) {
        ring.unlink(node);
    }

    public Iterable<Node<K, V>> coldFirst() {
        return () -> new Iterator<>() {
            private Node<K, V> cursor = ring.last();
            // two laps at most: the second finds every bit clear
            private int steps = 2 * ring.size();
            private Node<K, V> ready;

            public boolean hasNext() {
                while (ready == null && cursor != null && steps-- > 0) {
                    Node<K, V> node = cursor;
                    cursor = ring.hotter(node);
                    if (!node.referenced) {
                        ready = node;
                    } else {
                        node.referenced = false;
                        ring.moveToFront(node);
                        if (cursor == null) cursor = node;
                    }
                }
                return ready != null;
            }

            public Node<K, V> next() {
                hasNext();
                Node<K, V> node = ready;
                ready = null;
                return node;
            }
        };
    }
}
