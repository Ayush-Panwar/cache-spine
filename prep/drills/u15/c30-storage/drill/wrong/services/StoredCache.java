package services;

import repository.Storage;

/**
 * The wrong version: the values are freed where this class removes them itself, in
 * put and in remove. An entry the cache evicts, expires or clears is never freed.
 */
public final class StoredCache<K, V> {
    private final Cache<K, Long> index;
    private final Storage<V> storage;

    public StoredCache(CacheBuilder<K, Long> builder, Storage<V> storage) {
        this.storage = storage;
        this.index = builder.build();
    }

    public void put(K key, V value) {
        put(key, value, Cache.NO_TTL);
    }

    public void put(K key, V value, long ttl) {
        Long old = index.peek(key);
        if (old != null) storage.free(old);
        index.put(key, storage.store(value), ttl);
    }

    public V get(K key) {
        Long handle = index.get(key);
        return handle == null ? null : storage.read(handle);
    }

    public void remove(K key) {
        Long old = index.remove(key);
        if (old != null) storage.free(old);
    }

    public void clear() {
        index.clear();
    }

    public int size() {
        return index.size();
    }
}
