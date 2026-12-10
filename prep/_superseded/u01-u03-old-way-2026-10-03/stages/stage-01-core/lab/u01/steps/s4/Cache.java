package lab.u01.steps.s4;

import java.util.HashMap;
import java.util.Map;

/** Step 4. The map points at a node of a linked list, so no read ever searches. */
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
    private Node<K, V> hot;    // most recently used; null when the list is empty
    private Node<K, V> cold;   // least recently used; null when the list is empty
    public long steps;         // measuring only: links written

    public Cache(int capacity) {
        this.capacity = capacity;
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
            Node<K, V> victim = cold;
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
        if (n.prev == null) hot = n.next;    // n was the hottest
        else n.prev.next = n.next;
        if (n.next == null) cold = n.prev;   // n was the coldest
        else n.next.prev = n.prev;
        steps += 2;
    }

    private void linkHot(Node<K, V> n) {
        n.prev = null;
        n.next = hot;
        if (hot == null) cold = n;          // the list was empty
        else hot.prev = n;
        hot = n;
        steps += 4;
    }

    public int size() {
        return map.size();
    }
}
