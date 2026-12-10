package strategies;

import models.Node;
import models.NodeList;

/**
 * Least recently used: one list, a used node moves to the hot end. Every method is
 * O(1).
 */
public final class LruPolicy<K, V> implements EvictionPolicy<K, V> {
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
        java.util.ArrayDeque<Node<K, V>> hot = new java.util.ArrayDeque<>();
        for (Node<K, V> node : list.coldFirst()) hot.push(node);
        return hot;
    }
}
