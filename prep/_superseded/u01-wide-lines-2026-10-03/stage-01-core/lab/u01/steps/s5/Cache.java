package lab.u01.steps.s5;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Step 5. One sentinel node closes the list into a ring. No special cases. */
public class Cache<K, V> {
    static final class Node<K, V> {
        final K key;
        V value;
        Node<K, V> prev;
        Node<K, V> next;

        Node(K key, V value) {
            this.key = key;
            this.value = value;
        }
    }

    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final Node<K, V> head = new Node<>(null, null);    // the sentinel
    int peak;                                      // the most entries ever held

    public Cache(int capacity) {
        this.capacity = capacity;
        head.prev = head;
        head.next = head;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node == null) return null;
        moveToFront(node);
        return node.value;
    }

    public void put(K key, V value) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            moveToFront(node);
        } else {
            node = new Node<>(key, value);
            map.put(key, node);
            addFirst(node);
        }
        peak = Math.max(peak, map.size());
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

    /** The keys, the one that would leave first at the front. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> node = head.prev; node != head; node = node.prev) {
            keys.add(node.key);
        }
        return keys;
    }

    public static void main(String[] args) {
        Cache<String, Integer> cache = new Cache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);
        System.out.println("put a=1, put b=2      keys " + cache.keys());
        System.out.println("get a -> " + cache.get("a")
            + "            keys " + cache.keys());
        cache.put("c", 3);
        System.out.println("put c=3               keys " + cache.keys());
        boolean right = cache.keys().equals(List.of("a", "c"));

        Cache<String, Integer> one = new Cache<>(1);
        one.put("a", 1);
        one.put("b", 2);
        System.out.println("capacity 1: put a=1, put b=2      keys " + one.keys());
        right &= one.keys().equals(List.of("b"));

        System.out.println("capacity 2, most entries held at once: " + cache.peak);
        boolean pass = right && cache.peak == 3;
        System.out.println("VERDICT: " + (pass ? "PASS" : "FAIL")
            + "  step 5 keeps step 4's order with no special case; it held "
            + cache.peak + " at capacity 2");
    }
}
