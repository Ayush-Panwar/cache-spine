package lab.u21.wrong;

import java.util.LinkedHashMap;
import java.util.Map;
import services.Cache;

/**
 * The wrong version: an undo log. Inside a transaction a write goes straight into
 * the cache, and the session remembers what each key held before. COMMIT forgets
 * the log; ROLLBACK puts the old values back.
 */
public final class UndoLogSession<K, V> {
    private final Cache<K, V> cache;
    private Map<K, V> before;             // null: no transaction

    public UndoLogSession(Cache<K, V> cache) {
        this.cache = cache;
    }

    public V get(K key) {
        return cache.get(key);
    }

    public void set(K key, V value) {
        remember(key);
        cache.put(key, value);
    }

    public void delete(K key) {
        remember(key);
        cache.remove(key);
    }

    private void remember(K key) {
        if (before != null && !before.containsKey(key)) {
            before.put(key, cache.peek(key));
        }
    }

    public void begin() {
        before = new LinkedHashMap<>();
    }

    public void commit() {
        before = null;
    }

    public void rollback() {
        for (Map.Entry<K, V> e : before.entrySet()) {
            if (e.getValue() == null) cache.remove(e.getKey());
            else cache.put(e.getKey(), e.getValue());
        }
        before = null;
    }
}
