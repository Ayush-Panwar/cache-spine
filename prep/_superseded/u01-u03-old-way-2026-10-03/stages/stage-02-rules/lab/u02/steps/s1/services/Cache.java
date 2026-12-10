package services;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import models.Entry;

/** Stage 1's cache with a second rule added the quick way: a flag. */
public class Cache<K, V> {
    private final int capacity;
    private final boolean fifo;   // true: first in, first out
    private final Map<K, Entry<K, V>> map = new HashMap<>();
    private final Entry<K, V> head = new Entry<>(null, null);   // sentinel: hot
    private final Entry<K, V> tail = new Entry<>(null, null);   // sentinel: cold

    public Cache(int capacity, boolean fifo) {
        if (capacity < 1) {
            throw new IllegalArgumentException("capacity must be at least 1");
        }
        this.capacity = capacity;
        this.fifo = fifo;
        head.next = tail;
        tail.prev = head;
    }

    /** O(1). The value, or null for a miss. A hit counts as a use. */
    public V get(K key) {
        Objects.requireNonNull(key, "key");
        Entry<K, V> e = map.get(key);
        if (e == null) return null;
        if (!fifo) touch(e);
        return e.value;
    }

    /** O(1). Stores or replaces. Either way the key is now the hottest. */
    public void put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        Entry<K, V> e = map.get(key);
        if (e != null) {
            e.value = value;
            if (!fifo) touch(e);
            return;
        }
        if (map.size() == capacity) {
            Entry<K, V> victim = coldest();
            unlink(victim);
            map.remove(victim.key);
        }
        e = new Entry<>(key, value);
        map.put(key, e);
        linkHot(e);
    }

    public int size() {
        return map.size();
    }

    private void touch(Entry<K, V> e) {
        unlink(e);
        linkHot(e);
    }

    private void unlink(Entry<K, V> e) {
        e.prev.next = e.next;
        e.next.prev = e.prev;
    }

    private void linkHot(Entry<K, V> e) {
        e.prev = head;
        e.next = head.next;
        head.next.prev = e;
        head.next = e;
    }

    private Entry<K, V> coldest() {
        return tail.prev;
    }

    /** For the checks, not for callers: a copy of what is held. Changes nothing. */
    public Map<String, Object> audit() {
        List<K> listKeys = new ArrayList<>();
        List<V> listValues = new ArrayList<>();
        for (Entry<K, V> e = head.next; e != tail; e = e.next) {
            listKeys.add(e.key);
            listValues.add(e.value);
        }
        Map<String, Object> seen = new HashMap<>();
        seen.put("capacity", capacity);
        seen.put("mapKeys", new ArrayList<>(map.keySet()));
        seen.put("listKeys", listKeys);        // hottest first
        seen.put("listValues", listValues);    // in the same order
        return seen;
    }
}
