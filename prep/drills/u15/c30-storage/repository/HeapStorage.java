package repository;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/** Values kept in this process. The one to test with; a file is another. */
public final class HeapStorage<V> implements Storage<V> {
    private final Map<Long, V> values = new ConcurrentHashMap<>();
    private final AtomicLong next = new AtomicLong();

    public long store(V value) {
        long handle = next.incrementAndGet();
        values.put(handle, value);
        return handle;
    }

    public V read(long handle) {
        return values.get(handle);
    }

    public void free(long handle) {
        values.remove(handle);
    }

    /** How many values are held now. */
    public int size() {
        return values.size();
    }
}
