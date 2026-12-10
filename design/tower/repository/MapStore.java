//@file 8
package repository;

import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * A store in memory, standing in for a database. It counts what it is asked, so a
 * run can show it.
 */
public final class MapStore<K, V> implements Store<K, V> {
    private final Map<K, V> rows = new ConcurrentHashMap<>();
    public final AtomicInteger reads = new AtomicInteger();
    public final AtomicInteger writes = new AtomicInteger();

    public V read(K key) {
        reads.incrementAndGet();
        return rows.get(key);
    }

    public void write(K key, V value) {
        writes.incrementAndGet();
        rows.put(key, value);
    }

    public void delete(K key) {
        writes.incrementAndGet();
        rows.remove(key);
    }

    /** A sorted copy, for printing and for comparing. */
    public Map<K, V> rows() {
        return new TreeMap<>(rows);
    }
}
