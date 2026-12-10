//@file 1
package models;

import java.util.Iterator;

/**
 * A doubly linked list of nodes around one sentinel, so no method has an empty-list
 * case.
 * head.next is the hottest node, head.prev the coldest.
 */
public final class NodeList<K, V> {
    private final Node<K, V> head = new Node<>(null, null);
    private int size;      //@2

    public NodeList() {
        head.prev = head;
        head.next = head;
    }

    public void addFirst(Node<K, V> node) {
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
        size++;      //@2
    }

    public void unlink(Node<K, V> node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
        node.prev = null;
        node.next = null;
        size--;      //@2
    }

    public void moveToFront(Node<K, V> node) {
        unlink(node);
        addFirst(node);
    }

    /** The coldest node, or null when the list is empty. */
    public Node<K, V> last() {
        return head.prev == head ? null : head.prev;
    }

    /** The next node towards the hot end, or null after the hottest. */
    public Node<K, V> hotter(Node<K, V> node) {
        return node.prev == head ? null : node.prev;
    }

    //@2{
    public int size() {
        return size;
    }

    public boolean isEmpty() {
        return size == 0;
    }

    //@}

    /** Every node, coldest first. */
    public Iterable<Node<K, V>> coldFirst() {
        return () -> new Iterator<>() {
            private Node<K, V> cursor = last();

            public boolean hasNext() {
                return cursor != null;
            }

            public Node<K, V> next() {
                Node<K, V> node = cursor;
                cursor = hotter(node);
                return node;
            }
        };
    }
}
