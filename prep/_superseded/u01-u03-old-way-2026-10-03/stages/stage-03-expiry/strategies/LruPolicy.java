package strategies;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Least recently used: the key used longest ago leaves. */
public class LruPolicy<K> implements EvictionPolicy<K> {

    /** One key, and its place in the order of use. */
    private static class Node<K> {
        final K key;
        Node<K> prev;   // the hotter neighbour
        Node<K> next;   // the colder neighbour

        Node(K key) {
            this.key = key;
        }
    }

    private final Map<K, Node<K>> nodes = new HashMap<>();
    private final Node<K> head = new Node<>(null);   // sentinel: hot
    private final Node<K> tail = new Node<>(null);   // sentinel: cold

    public LruPolicy() {
        head.next = tail;
        tail.prev = head;
    }

    @Override
    public void onInsert(K key) {
        Node<K> e = new Node<>(key);
        nodes.put(key, e);
        linkHot(e);
    }

    @Override
    public void onRead(K key) {
        touch(nodes.get(key));
    }

    @Override
    public void onWrite(K key) {
        touch(nodes.get(key));
    }

    @Override
    public K evict() {
        Node<K> victim = coldest();
        unlink(victim);
        nodes.remove(victim.key);
        return victim.key;
    }

    /** O(1). The map finds the node, wherever it is. */
    @Override
    public void remove(K key) {
        unlink(nodes.remove(key));
    }

    @Override
    public List<K> keys() {
        List<K> keys = new ArrayList<>();
        for (Node<K> e = head.next; e != tail; e = e.next) {
            keys.add(e.key);
        }
        return keys;
    }

    private void touch(Node<K> e) {
        unlink(e);
        linkHot(e);
    }

    private void unlink(Node<K> e) {
        e.prev.next = e.next;
        e.next.prev = e.prev;
    }

    private void linkHot(Node<K> e) {
        e.prev = head;
        e.next = head.next;
        head.next.prev = e;
        head.next = e;
    }

    private Node<K> coldest() {
        return tail.prev;
    }
}
