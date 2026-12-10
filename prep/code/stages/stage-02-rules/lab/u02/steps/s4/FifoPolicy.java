package lab.u02.steps.s4;

import lab.u02.steps.s2.EvictionPolicy;
import models.Node;
import models.NodeList;

/** First in, first out: the same list as LRU, and a use moves nothing. */
public final class FifoPolicy<K, V> implements EvictionPolicy<K, V> {
    private final NodeList<K, V> list = new NodeList<>();

    public void onInsert(Node<K, V> node) {
        list.addFirst(node);
    }

    public void onAccess(Node<K, V> node) {
    }

    public void onRemove(Node<K, V> node) {
        list.unlink(node);
    }

    public Iterable<Node<K, V>> coldFirst() {
        return list.coldFirst();
    }
}
