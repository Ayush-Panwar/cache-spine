package services;

import repository.Storage;

/**
 * A cache whose values live in a storage. It has a whole cache from keys to
 * handles, and frees a handle when the cache says its entry, or its old value,
 * has left.
 */
public final class StoredCache<K, V> {
    private final Cache<K, Long> index;
    private final Storage<V> storage;

    public StoredCache(CacheBuilder<K, Long> builder, Storage<V> storage) {
        this.storage = storage;
        // every exit is told once, so this is the only line that frees
        this.index = builder.listener(event -> storage.free(event.value)).build();
    }

    public void put(K key, V value) {
        put(key, value, Cache.NO_TTL);
    }

    public void put(K key, V value, long ttl) {
        long handle = storage.store(value);
        index.put(key, handle, ttl);
        // a refused put changed nothing and told nobody, so no event will free this
        if (!Long.valueOf(handle).equals(index.peek(key))) storage.free(handle);
    }

    /** The value, or null. A value freed between the two steps reads as a miss. */
    public V get(K key) {
        Long handle = index.get(key);
        return handle == null ? null : storage.read(handle);
    }

    public void remove(K key) {
        index.remove(key);
    }

    public void clear() {
        index.clear();
    }

    public int size() {
        return index.size();
    }
}
