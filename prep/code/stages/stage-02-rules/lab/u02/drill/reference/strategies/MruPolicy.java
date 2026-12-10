package strategies;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import models.Node;
import models.NodeList;

/**
 * Most recently used: the entry used last leaves first. The same list as LRU, read
 * from the other end. NodeList only walks from its cold end, so coldFirst() copies
 * and reverses: O(n) for each eviction. Insert, use and remove are O(1).
 */
public final class MruPolicy<K, V> implements EvictionPolicy<K, V> {
    private final NodeList<K, V> list = new NodeList<>();

    public void onInsert(Node<K, V> node) {
        list.addFirst(node);
    }

    public void onAccess(Node<K, V> node) {
        list.moveToFront(node);
    }

    public void onRemove(Node<K, V> node) {
        list.unlink(node);
    }

    public Iterable<Node<K, V>> coldFirst() {
        List<Node<K, V>> order = new ArrayList<>();
        for (Node<K, V> node : list.coldFirst()) order.add(node);
        Collections.reverse(order);
        return order;
    }
}
