package lab.u21.steps.s2;

import java.util.Map;
import lab.u21.steps.s1.Cache;

/**
 * Step 2: one client's view of the store. BEGIN opens a layer; writes collect in
 * it, where only this session can see them; COMMIT puts them into the cache, one
 * by one; ROLLBACK drops the layer.
 */
public final class Session<K, V> {
    private final Cache<K, V> cache;
    private WriteLayer<K, V> open;        // null: no transaction

    public Session(Cache<K, V> cache) {
        this.cache = cache;
    }

    /** This session's own uncommitted write if it has one; otherwise the cache. */
    public V get(K key) {
        if (open != null && open.contains(key)) return open.get(key).value;
        return cache.get(key);
    }

    public void set(K key, V value) {
        set(key, value, Cache.NO_TTL);
    }

    public void set(K key, V value, long ttl) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        if (open == null) {
            cache.put(key, value, ttl);
            return;
        }
        open.put(key, new Write<>(value, ttl));
    }

    public void delete(K key) {
        if (open == null) {
            cache.remove(key);
            return;
        }
        open.put(key, Write.delete());
    }

    public void begin() {
        if (open != null) {
            throw new IllegalStateException("already in a transaction");
        }
        open = new WriteLayer<>();
    }

    public void commit() {
        if (open == null) throw new IllegalStateException("no transaction");
        for (Map.Entry<K, Write<V>> e : open.writes().entrySet()) {
            Write<V> write = e.getValue();
            if (write.isDelete()) cache.remove(e.getKey());
            else cache.put(e.getKey(), write.value, write.ttl);
        }
        open = null;
    }

    public void rollback() {
        if (open == null) throw new IllegalStateException("no transaction");
        open = null;
    }
}
