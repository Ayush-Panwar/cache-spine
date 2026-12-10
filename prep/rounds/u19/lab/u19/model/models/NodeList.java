package models;

/**
 * The order of use. A ring through one dummy head: the most recently used node
 * sits after the head, the least recently used before it.
 */
public final class NodeList<K, V> {
    private final Node<K, V> head = new Node<>(null, null);

    public NodeList() {
        head.prev = head;
        head.next = head;
    }

    public void addFirst(Node<K, V> node) {
        node.prev = head;
        node.next = head.next;
        head.next.prev = node;
        head.next = node;
    }

    public void unlink(Node<K, V> node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
        node.prev = null;
        node.next = null;
    }

    public void moveToFront(Node<K, V> node) {
        unlink(node);
        addFirst(node);
    }

    /** The least recently used node, or null when the list is empty. */
    public Node<K, V> last() {
        return head.prev == head ? null : head.prev;
    }

    /** The node used just after this one, or null at the most recent. */
    public Node<K, V> hotter(Node<K, V> node) {
        return node.prev == head ? null : node.prev;
    }
}
