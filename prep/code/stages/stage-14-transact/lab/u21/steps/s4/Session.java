package lab.u21.steps.s4;

import models.Write;

/**
 * Step 4: a time to live is turned into a deadline at the SET, by the cache's own
 * clock. The layer, the read and the COMMIT all use that one number.
 */
public final class Session<K, V> {
    private final Cache<K, V> cache;
    private WriteLayer<K, V> open;        // null: no transaction

    public Session(Cache<K, V> cache) {
        this.cache = cache;
    }

    /** This session's own uncommitted write if it has one; otherwise the cache. */
    public V get(K key) {
        if (open != null && open.contains(key)) {
            Write<V> write = open.get(key);
            return write.expiresAt <= cache.clock().now() ? null : write.value;
        }
        return cache.get(key);
    }

    public void set(K key, V value) {
        set(key, value, Cache.NO_TTL);
    }

    /** The time to live counts from now, the moment of the SET. */
    public void set(K key, V value, long ttl) {
        if (key == null || value == null) {
            throw new IllegalArgumentException("null key or value");
        }
        write(key, new Write<>(value, ttl <= 0 ? Write.NEVER : cache.clock().now()
                + ttl));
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
