package lab.u21.steps.s3;

import lab.u21.steps.s2.Write;
import lab.u21.steps.s2.WriteLayer;

/**
 * Step 3: COMMIT hands the cache the whole layer, once. A write outside a
 * transaction is a layer of one write, so there is one way into the cache.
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
        write(key, new Write<>(value, ttl));
    }

    public void delete(K key) {
        write(key, Write.delete());
    }

    private void write(K key, Write<V> write) {
        if (open == null) {
            WriteLayer<K, V> single = new WriteLayer<>();
            single.put(key, write);
            cache.applyAll(single);
            return;
        }
        open.put(key, write);
    }

    public void begin() {
        if (open != null) {
            throw new IllegalStateException("already in a transaction");
        }
        open = new WriteLayer<>();
    }

    public void commit() {
        if (open == null) throw new IllegalStateException("no transaction");
        WriteLayer<K, V> ready = open;
        open = null;
        if (!ready.isEmpty()) cache.applyAll(ready);
    }

    public void rollback() {
        if (open == null) throw new IllegalStateException("no transaction");
        open = null;
    }
}
