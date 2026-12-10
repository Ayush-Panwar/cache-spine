package lab.u01.steps.s5;

import java.util.HashMap;
import java.util.Map;

/** Step 5. Two sentinel nodes, so every real node always has two neighbours. */
public class Cache<K, V> {
    private static class Node<K, V> {
        final K key;
        V value;
        Node<K, V> prev;   // the hotter neighbour
        Node<K, V> next;   // the colder neighbour

        Node(K key, V value) {
            this.key = key;
            this.value = value;
        }
    }

    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final Node<K, V> head = new Node<>(null, null);   // sentinel, hot side
    private final Node<K, V> tail = new Node<>(null, null);   // sentinel, cold side
    public long steps;                                        // measuring only

    public Cache(int capacity) {
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    public V get(K key) {
        Node<K, V> n = map.get(key);
        if (n == null) return null;
        touch(n);
        return n.value;
    }

    public void put(K key, V value) {
        Node<K, V> n = map.get(key);
        if (n != null) {
            n.value = value;
            touch(n);
            return;
        }
        if (map.size() == capacity) {
            Node<K, V> victim = coldest();
            unlink(victim);
            map.remove(victim.key);
        }
        n = new Node<>(key, value);
        map.put(key, n);
        linkHot(n);
    }

    private void touch(Node<K, V> n) {
        unlink(n);
        linkHot(n);
    }

    private void unlink(Node<K, V> n) {
        n.prev.next = n.next;
        n.next.prev = n.prev;
        steps += 2;
    }

    private void linkHot(Node<K, V> n) {
        n.prev = head;
        n.next = head.next;
        head.next.prev = n;
        head.next = n;
        steps += 4;
    }

    private Node<K, V> coldest() {
        return tail.prev;
    }

    public int size() {
        return map.size();
    }
}
