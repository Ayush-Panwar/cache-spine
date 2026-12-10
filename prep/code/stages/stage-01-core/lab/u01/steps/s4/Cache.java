package lab.u01.steps.s4;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Step 4. The map points at a node, and the nodes are linked both ways. */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private Node<K, V> head;          // the hottest node, null when empty
    private Node<K, V> tail;          // the coldest node, null when empty
    public long work;                 // links written, for the run

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            unlink(node);
            addFirst(node);
            return node.value;
        }
        return null;
    }

    public void put(K key, V value) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            unlink(node);
            addFirst(node);
            return;
        }
        node = new Node<>(key, value);
        map.put(key, node);
        addFirst(node);
        if (map.size() > capacity) {
            Node<K, V> victim = tail;
            unlink(victim);
            map.remove(victim.key);
        }
    }

    private void addFirst(Node<K, V> node) {
        node.prev = null;
        node.next = head;
        if (head != null) head.prev = node;
        else tail = node;
        head = node;
        work += 4;        // the four links written above
    }

    private void unlink(Node<K, V> node) {
        if (node.prev != null) node.prev.next = node.next;
        else head = node.next;
        if (node.next != null) node.next.prev = node.prev;
        else tail = node.prev;
        node.prev = null;
        node.next = null;
        work += 4;        // the four links written above
    }

    public int size() {
        return map.size();
    }

    /** The keys, coldest first. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> n = tail; n != null; n = n.prev) keys.add(n.key);
        return keys;
    }
}
