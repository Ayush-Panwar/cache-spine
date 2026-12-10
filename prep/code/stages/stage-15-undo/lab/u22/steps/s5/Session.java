package lab.u22.steps.s5;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import models.Write;
import models.WriteLayer;
import services.Cache;
import strategies.CommitRule;
import strategies.MergeIntoParent;

/**
 * One client's view of the store. Outside a transaction a write goes straight to
 * the cache.
 * Inside one, writes collect in a layer that only this session can see; BEGIN
 * inside BEGIN adds a
 * layer. COMMIT hands the cache one write-set, which it applies whole or refuses
 * whole.
 *
 * A session belongs to one client and one thread. Many sessions share one cache.
 */
public final class Session<K, V> {
    private final Cache<K, V> cache;
    private final CommitRule<K, V> rule;
    // innermost on top
    private final Deque<WriteLayer<K, V>> layers = new ArrayDeque<>();
    // this session's changes, newest on top; and the ones it took back
    private final Deque<WriteCommand<K, V>> done = new ArrayDeque<>();
    private final Deque<WriteCommand<K, V>> undone = new ArrayDeque<>();

    public Session(Cache<K, V> cache) {
        this(cache, new MergeIntoParent<>());
    }

    public Session(Cache<K, V> cache, CommitRule<K, V> rule) {
        this.cache = cache;
        this.rule = rule;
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

    /**
     * The time to live counts from now, the moment of the SET, also when the COMMIT
     * comes later.
     */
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
            apply(single);
            return;
        }
        layers.peek().saw(key, cache.version(key));
        layers.peek().put(key, write);
    }

    public void begin() {
        layers.push(new WriteLayer<>());
    }

    /**
     * COMMIT. A conflict refuses the whole transaction: nothing of it is in the
     * cache, and it is closed.
     */
    public void commit() {
        if (layers.isEmpty()) throw new IllegalStateException("no transaction");
        WriteLayer<K, V> ready;
        try {
            ready = rule.commit(layers);
            if (ready != null && !ready.isEmpty()) apply(ready);
        } catch (RuntimeException refused) {
            layers.clear();
            throw refused;
        }
    }

    /** ROLLBACK drops the innermost open transaction, and nothing else. */
    public void rollback() {
        if (layers.isEmpty()) throw new IllegalStateException("no transaction");
        layers.pop();
    }

    public int depth() {
        return layers.size();
    }

    /**
     * Keys with a live value, as this session sees them: the cache's, changed by
     * its own open writes.
     */
    public int count() {
        int count = cache.size();
        Set<K> counted = new HashSet<>();
        for (WriteLayer<K, V> layer : layers) {
            for (Map.Entry<K, Write<V>> e : layer.writes().entrySet()) {
                if (!counted.add(e.getKey())) continue;
                boolean inCache = cache.containsKey(e.getKey());
                if (e.getValue().isDelete() && inCache) count--;
                if (!e.getValue().isDelete() && !inCache) count++;
            }
        }
        return count;
    }

    private void apply(WriteLayer<K, V> set) {
        WriteCommand<K, V> command = new WriteCommand<>(cache, set);
        command.execute();
        done.push(command);
    }

    /** Take back this session's last change. A refused undo stays on the pile. */
    public boolean undo() {
        if (done.isEmpty()) return false;
        done.peek().undo();
        undone.push(done.pop());
        return true;
    }

    /** Apply again the change that was last taken back. */
    public boolean redo() {
        if (undone.isEmpty()) return false;
        undone.peek().execute();
        done.push(undone.pop());
        return true;
    }
}
