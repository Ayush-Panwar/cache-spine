package lab.u21.steps.s6;

import java.util.ArrayDeque;
import java.util.Deque;
import models.Write;
import models.WriteLayer;
import services.Cache;

/**
 * Step 6: BEGIN inside BEGIN. The one layer becomes a stack of layers, innermost
 * on top. An inner COMMIT hands its writes to the layer below; only the outermost
 * COMMIT reaches the cache. ROLLBACK drops the innermost layer.
 */
public final class Session<K, V> {
    private final Cache<K, V> cache;
    // innermost on top
    private final Deque<WriteLayer<K, V>> layers = new ArrayDeque<>();

    public Session(Cache<K, V> cache) {
        this.cache = cache;
    }

    /**
     * This session's own uncommitted write if it has one, innermost layer first;
     * otherwise the cache.
     */
    public V get(K key) {
        for (WriteLayer<K, V> layer : layers) {
            if (!layer.contains(key)) continue;
            Write<V> write = layer.get(key);
            return write.expiresAt <= cache.clock().now() ? null : write.value;
        }
        if (!layers.isEmpty()) layers.peek().saw(key, cache.version(key));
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
        if (layers.isEmpty()) {
            WriteLayer<K, V> single = new WriteLayer<>();
            single.put(key, write);
            cache.applyAll(single);
            return;
        }
        layers.peek().saw(key, cache.version(key));
        layers.peek().put(key, write);
    }

    public void begin() {
        layers.push(new WriteLayer<>());
    }

    /**
     * COMMIT. An inner one goes to the layer around it. The outermost one goes to
     * the cache; a conflict refuses it whole, and it is closed.
     */
    public void commit() {
        if (layers.isEmpty()) throw new IllegalStateException("no transaction");
        WriteLayer<K, V> top = layers.pop();
        if (!layers.isEmpty()) {
            layers.peek().absorb(top);
            return;
        }
        if (!top.isEmpty()) cache.applyAll(top);
    }

    /** ROLLBACK drops the innermost open transaction, and nothing else. */
    public void rollback() {
        if (layers.isEmpty()) throw new IllegalStateException("no transaction");
        layers.pop();
    }

    public int depth() {
        return layers.size();
    }
}
