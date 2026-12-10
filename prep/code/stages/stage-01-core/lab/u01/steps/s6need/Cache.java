package lab.u01.steps.s6need;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lab.u01.steps.s4.Node;
import lab.u01.steps.s6.NodeList;

/**
 * Step 6, the first try: the pointer work has moved into NodeList, and this class
 * still reaches for the sentinel. It does not compile; run-all.sh records what
 * javac says in runs/need-s6.txt.
 */
public class Cache<K, V> {
    private final int capacity;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final NodeList<K, V> list = new NodeList<>();

    public Cache(int capacity) {
        this.capacity = capacity;
    }

    public V get(K key) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            list.moveToFront(node);
            return node.value;
        }
        return null;
    }

    public void put(K key, V value) {
        Node<K, V> node = map.get(key);
        if (node != null) {
            node.value = value;
            list.moveToFront(node);
            return;
        }
        node = new Node<>(key, value);
        map.put(key, node);
        list.addFirst(node);
        if (map.size() > capacity) {
            Node<K, V> victim = list.head.prev;
            list.unlink(victim);
            map.remove(victim.key);
        }
    }

    public int size() {
        return map.size();
    }

    /** The keys, coldest first. */
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        Node<K, V> n = list.head.prev;
        while (n != list.head) {
            keys.add(n.key);
            n = n.prev;
        }
        return keys;
    }
}
