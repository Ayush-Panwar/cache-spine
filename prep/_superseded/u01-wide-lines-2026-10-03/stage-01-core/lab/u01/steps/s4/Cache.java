package lab.u01.steps.s4;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/** Step 4. The map points at a node of a doubly linked list. No search. */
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
    private Node<K, V> head;                       // the hottest node, or null
    private Node<K, V> tail;                       // the coldest node, or null
    long touched;                                  // links written

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node == null) return null;
        unlink(node);
        addFirst(node);
        return node.value;
    }

    public void put(K key, V value) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            unlink(node);
            addFirst(node);
        } else {
            node = new Node<>(key, value);
            map.put(key, node);
            addFirst(node);
        }
        if (map.size() > capacity) {
            Node<K, V> victim = tail;
            unlink(victim);
            map.remove(victim.key);
        }
    }

    private void addFirst(Node<K, V> node) {
        node.prev = null;
        node.next = head;
        if (head == null) tail = node;
        else head.prev = node;
        head = node;
        touched += 4;
    }

    private void unlink(Node<K, V> node) {
        if (node.prev == null) head = node.next;
        else node.prev.next = node.next;
        if (node.next == null) tail = node.prev;
        else node.next.prev = node.prev;
        touched += 2;
    }

    /** The keys, the one that would leave first at the front. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> node = tail; node != null; node = node.prev) {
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

        System.out.println();
        System.out.println("the cost of one get, counted in links written");
        boolean constant = true;
        for (int n : new int[] {1_000, 10_000, 100_000}) {
            Cache<Integer, Integer> big = new Cache<>(n);
            for (int i = 0; i < n; i++) big.put(i, i);
            big.touched = 0;
            Random random = new Random(1);
            int gets = 1_000;
            for (int i = 0; i < gets; i++) big.get(random.nextInt(n));
            long perGet = big.touched / gets;
            System.out.printf(
                "  %,7d entries   %,d gets   %,11d links   %,7d per get%n",
                n, gets, big.touched, perGet);
            constant &= perGet == 6;
        }
        System.out.println("VERDICT: " + (right && constant ? "PASS" : "FAIL")
            + "  step 4 evicts the right key; a get writes 6 links at every size");
    }
}
