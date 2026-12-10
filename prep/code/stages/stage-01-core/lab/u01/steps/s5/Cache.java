package lab.u01.steps.s5;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lab.u01.steps.s4.Node;

/** Step 5. One sentinel node closes the list into a ring: no end is ever null. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final Node<K, V> head = new Node<>(null, null);

    public Cache(int capacity) {
        this.capacity = capacity;
        head.prev = head;
        head.next = head;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            moveToFront(node);
            return node.value;
        }
        return null;
    }

    public void put(K key, V value) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            moveToFront(node);
            return;
        }
        node = new Node<>(key, value);
        map.put(key, node);
        addFirst(node);
        if (map.size() > capacity) {
            Node<K, V> victim = head.prev;
            unlink(victim);
            map.remove(victim.key);
        }
    }

    private void addFirst(Node<K, V> node) {
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
    }

    private void unlink(Node<K, V> node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
        node.prev = null;
        node.next = null;
    }

    private void moveToFront(Node<K, V> node) {
        unlink(node);
        addFirst(node);
    }

    public int size() {
        return map.size();
    }

    /** The keys, coldest first. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> n = head.prev; n != head; n = n.prev) keys.add(n.key);
        return keys;
    }
}
